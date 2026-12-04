import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import {
  attemptSync,
  fail,
  type OAuthStartView,
  ok,
  type Result,
  type SourceAuthDetectionView,
  type SourceToolsView,
  type SourceView,
} from "@toolway/shared";
import { parseClientConfig } from "@toolway/shared/importers";
import type { CommandRunner } from "@/constants/commands.constants";
import { openBrowser } from "@/lib/browser";
import { printJson, wantsJson } from "@/lib/json-output";
import { confirmRemoval, runNoun } from "@/lib/noun";
import { renderDetail, renderTable } from "@/lib/table";
import { resolveConnection } from "@/services/config.service";
import { callApi, pushSources } from "@/services/toolway-api.service";

const LOGIN_POLL_MS = 2000;
const LOGIN_TIMEOUT_MS = 5 * 60 * 1000;

const SOURCE_COLUMNS = [
  { key: "name", label: "NAME" },
  { key: "kind", label: "KIND" },
  { key: "status", label: "STATUS" },
  { key: "toolCount", label: "TOOLS" },
  { key: "enabled", label: "ENABLED" },
];

const TOOL_COLUMNS = [
  { key: "name", label: "NAME" },
  { key: "description", label: "DESCRIPTION" },
];

// Write directly to stdout; --json mode reroutes console.log to stderr.
const print = (text: string) => process.stdout.write(`${text}\n`);

const usage = (text: string) => fail("USAGE", `Usage: toolway sources ${text}`);

const parse = (args: string[]) =>
  attemptSync(
    () =>
      parseArgs({
        args,
        allowPositionals: true,
        options: {
          json: { type: "boolean" },
          yes: { type: "boolean" },
          file: { type: "string" },
          url: { type: "string" },
        },
      }),
    "USAGE",
  );

const sourcePath = (name: string) => `/sources/${encodeURIComponent(name)}`;

const readInput = async (file: string): Promise<Result<unknown>> => {
  const text = file === "-" ? ok(await Bun.stdin.text()) : attemptSync(() => readFileSync(file, "utf8"), "INVALID_INPUT");
  if (text.error) return text;
  const parsed = attemptSync<unknown>(() => JSON.parse(text.data), "INVALID_INPUT");
  if (parsed.error) return fail("INVALID_INPUT", `Invalid JSON: ${parsed.error.message}`);
  return ok(parsed.data);
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const showSource = (source: SourceView, json: boolean) => {
  if (json) printJson(source);
  else print(renderDetail(source as unknown as Record<string, unknown>));
};

const listVerb = async (args: string[]): Promise<Result<null>> => {
  const connection = resolveConnection();
  if (connection.error) return connection;
  const sources = await callApi<SourceView[]>(connection.data, "GET", "/sources");
  if (sources.error) return sources;
  if (wantsJson(args)) printJson(sources.data);
  else
    print(
      renderTable(
        SOURCE_COLUMNS,
        sources.data.map((source) => ({ ...source, kind: source.config.kind })),
      ),
    );
  return ok(null);
};

const getVerb = async (args: string[]): Promise<Result<null>> => {
  const parsed = parse(args);
  const name = parsed.data?.positionals[0];
  if (!name) return usage("get <name>");
  const connection = resolveConnection();
  if (connection.error) return connection;
  const source = await callApi<SourceView>(connection.data, "GET", sourcePath(name));
  if (source.error) return source;
  showSource(source.data, wantsJson(args));
  return ok(null);
};

const toolsVerb = async (args: string[]): Promise<Result<null>> => {
  const parsed = parse(args);
  const name = parsed.data?.positionals[0];
  if (!name) return usage("tools <name>");
  const connection = resolveConnection();
  if (connection.error) return connection;
  const tools = await callApi<SourceToolsView>(connection.data, "GET", `${sourcePath(name)}/tools`);
  if (tools.error) return tools;
  if (wantsJson(args)) printJson(tools.data);
  else print(renderTable(TOOL_COLUMNS, tools.data.tools as unknown as Record<string, unknown>[]));
  return ok(null);
};

const addVerb = async (args: string[]): Promise<Result<null>> => {
  const ADD_USAGE = "add [name] (--file <path>|- | --url <url>)";
  const parsed = parse(args);
  if (parsed.error) return usage(ADD_USAGE);
  const { positionals, values } = parsed.data;
  const file = values.file ?? (positionals[1] === "-" ? "-" : undefined);
  const name = positionals[0] === "-" ? undefined : positionals[0];
  if (Boolean(file) === Boolean(values.url)) return usage(ADD_USAGE);
  const json = wantsJson(args);
  const connection = resolveConnection();
  if (connection.error) return connection;

  // URL: detect auth, then create a remote MCP source
  if (values.url) {
    if (!name) return usage(ADD_USAGE);
    const detected = await callApi<SourceAuthDetectionView>(connection.data, "POST", "/sources/detect-auth", {
      url: values.url,
    });
    if (detected.error) return detected;
    const created = await callApi<SourceView>(connection.data, "POST", "/sources", {
      name,
      config: { kind: "mcp", url: values.url },
    });
    if (created.error) return created;
    showSource(created.data, json);
    if (!json && detected.data.auth === "oauth") print(`Run toolway sources login ${created.data.name} to sign in.`);
    return ok(null);
  }

  const input = await readInput(file ?? "-");
  if (input.error) return input;
  if (!isObject(input.data)) return fail("INVALID_INPUT", "Source input must be a JSON object.");

  // Client config with mcpServers: import every server
  if ("mcpServers" in input.data) {
    const sources = parseClientConfig(JSON.stringify(input.data), process.env);
    if (sources.error) return sources;
    const imported = await pushSources(connection.data, sources.data);
    if (imported.error) return imported;
    if (json) printJson(imported.data);
    else
      print(
        renderTable(
          [
            { key: "name", label: "NAME" },
            { key: "result", label: "RESULT" },
          ],
          [
            ...imported.data.imported.map((importedName) => ({ name: importedName, result: "imported" })),
            ...imported.data.skipped.map(({ name, reason }) => ({ name, result: `skipped, ${reason}` })),
          ],
        ),
      );
    return ok(null);
  }

  // Single source: a bare config (has kind) or a full create body
  if (!name && typeof input.data.name !== "string") return usage(ADD_USAGE);
  const body = "kind" in input.data ? { name, config: input.data } : { ...input.data, ...(name ? { name } : {}) };
  const created = await callApi<SourceView>(connection.data, "POST", "/sources", body);
  if (created.error) return created;
  showSource(created.data, json);
  return ok(null);
};

const editVerb = async (args: string[]): Promise<Result<null>> => {
  const parsed = parse(args);
  if (parsed.error) return usage("edit <name> [--file <path>|-]");
  const { positionals, values } = parsed.data;
  const name = positionals[0];
  if (!name) return usage("edit <name> [--file <path>|-]");
  const file = values.file ?? (positionals[1] === "-" ? "-" : undefined);
  const connection = resolveConnection();
  if (connection.error) return connection;

  if (!file) {
    const source = await callApi<SourceView>(connection.data, "GET", sourcePath(name));
    if (source.error) return source;
    print(JSON.stringify(source.data.config, null, 2));
    return ok(null);
  }

  const input = await readInput(file);
  if (input.error) return input;
  if (!isObject(input.data)) return fail("INVALID_INPUT", "Config must be a JSON object.");
  const updated = await callApi<SourceView>(connection.data, "PATCH", sourcePath(name), { config: input.data });
  if (updated.error) return updated;
  showSource(updated.data, wantsJson(args));
  return ok(null);
};

const rmVerb = async (args: string[]): Promise<Result<null>> => {
  const parsed = parse(args);
  const name = parsed.data?.positionals[0];
  if (!name) return usage("rm <name> [--yes]");
  const confirmed = await confirmRemoval(args, `Remove source ${name}?`);
  if (confirmed.error) return confirmed;
  const connection = resolveConnection();
  if (connection.error) return connection;
  const removed = await callApi<null>(connection.data, "DELETE", sourcePath(name));
  if (removed.error) return removed;
  if (wantsJson(args)) printJson(removed.data);
  else print(`Removed ${name}.`);
  return ok(null);
};

const testVerb = async (args: string[]): Promise<Result<null>> => {
  const parsed = parse(args);
  const name = parsed.data?.positionals[0];
  if (!name) return usage("test <name>");
  const connection = resolveConnection();
  if (connection.error) return connection;
  const source = await callApi<SourceView>(connection.data, "POST", `${sourcePath(name)}/test`);
  if (source.error) return source;
  showSource(source.data, wantsJson(args));
  return ok(null);
};

const loginVerb = async (args: string[]): Promise<Result<null>> => {
  const parsed = parse(args);
  const name = parsed.data?.positionals[0];
  if (!name) return usage("login <name>");
  const json = wantsJson(args);
  const connection = resolveConnection();
  if (connection.error) return connection;
  const started = await callApi<OAuthStartView>(connection.data, "POST", `${sourcePath(name)}/oauth`);
  if (started.error) return started;

  const url = started.data.authorizationUrl;
  if (url) {
    if (!openBrowser(url)) console.error(`Open this URL to sign in:\n${url}`);
    else console.error(`Opened ${url}`);
  }

  // Poll until the callback connects the source
  const deadline = Date.now() + LOGIN_TIMEOUT_MS;
  while (true) {
    const source = await callApi<SourceView>(connection.data, "GET", sourcePath(name));
    if (source.error) return source;
    if (source.data.status === "ok") {
      showSource(source.data, json);
      return ok(null);
    }
    if (Date.now() >= deadline) return fail("OAUTH_FAILED", `Timed out waiting for ${name} to sign in.`);
    await Bun.sleep(LOGIN_POLL_MS);
  }
};

const accountVerb = async (args: string[]): Promise<Result<null>> => {
  const parsed = parse(args);
  const [name, newName] = parsed.data?.positionals ?? [];
  if (!name || !newName) return usage("account <name> <new-name>");
  const connection = resolveConnection();
  if (connection.error) return connection;
  const created = await callApi<SourceView>(connection.data, "POST", `${sourcePath(name)}/accounts`, {
    name: newName,
  });
  if (created.error) return created;
  showSource(created.data, wantsJson(args));
  return ok(null);
};

export const sourcesCommand: CommandRunner = (args) =>
  runNoun(
    "sources",
    {
      list: listVerb,
      get: getVerb,
      tools: toolsVerb,
      add: addVerb,
      edit: editVerb,
      rm: rmVerb,
      test: testVerb,
      login: loginVerb,
      account: accountVerb,
    },
    args,
  );
