import type { ApiKeySecretView, ApiKeyView, AuditEventView, CreatedApiKeyView, Page } from "@toolway/shared";
import { fail, ok, type Result } from "@toolway/shared";
import type { CommandRunner } from "@/constants/commands.constants";
import { printJson, wantsJson } from "@/lib/json-output";
import { confirmRemoval, runNoun } from "@/lib/noun";
import { renderDetail, renderTable } from "@/lib/table";
import { resolveConnection } from "@/services/config.service";
import { callApi } from "@/services/toolway-api.service";

const KEY_COLUMNS = [
  { key: "id", label: "ID" },
  { key: "name", label: "NAME" },
  { key: "start", label: "START" },
  { key: "createdAt", label: "CREATED" },
  { key: "lastRequest", label: "LAST REQUEST" },
];

const ACTIVITY_COLUMNS = [
  { key: "createdAt", label: "TIME" },
  { key: "kind", label: "KIND" },
  { key: "action", label: "ACTION" },
  { key: "ok", label: "OK" },
  { key: "durationMs", label: "MS" },
  { key: "ip", label: "IP" },
];

const positionals = (args: string[]) => args.filter((arg) => !arg.startsWith("--"));

// Resolve the single required positional, or a USAGE error naming the verb.
const singleArg = (args: string[], usage: string): Result<string> => {
  const values = positionals(args);
  return values.length === 1 && values[0] ? ok(values[0]) : fail("USAGE", usage);
};

const print = (args: string[], data: unknown, human: () => string) => {
  if (wantsJson(args)) printJson(data);
  else process.stdout.write(`${human()}\n`);
};

const list = async (args: string[]): Promise<Result<null>> => {
  if (positionals(args).length) return fail("USAGE", "Usage: toolway keys list [--json]");
  const connection = resolveConnection();
  if (connection.error) return connection;
  const keys = await callApi<ApiKeyView[]>(connection.data, "GET", "/api-keys");
  if (keys.error) return keys;
  print(args, keys.data, () => renderTable(KEY_COLUMNS, keys.data as unknown as Record<string, unknown>[]));
  return ok(null);
};

const add = async (args: string[]): Promise<Result<null>> => {
  const name = singleArg(args, "Usage: toolway keys add <name> [--json]");
  if (name.error) return name;
  const connection = resolveConnection();
  if (connection.error) return connection;
  const created = await callApi<CreatedApiKeyView>(connection.data, "POST", "/api-keys", { name: name.data });
  if (created.error) return created;
  print(args, created.data, () => renderDetail({ ...created.data }));
  return ok(null);
};

const reveal = async (args: string[]): Promise<Result<null>> => {
  const id = singleArg(args, "Usage: toolway keys reveal <id> [--json]");
  if (id.error) return id;
  const connection = resolveConnection();
  if (connection.error) return connection;
  const secret = await callApi<ApiKeySecretView>(
    connection.data,
    "GET",
    `/api-keys/${encodeURIComponent(id.data)}/reveal`,
  );
  if (secret.error) return secret;
  print(args, secret.data, () => secret.data.key);
  return ok(null);
};

const rm = async (args: string[]): Promise<Result<null>> => {
  const id = singleArg(args, "Usage: toolway keys rm <id> [--yes] [--json]");
  if (id.error) return id;
  const confirmed = await confirmRemoval(args, `Delete API key ${id.data}?`);
  if (confirmed.error) return confirmed;
  const connection = resolveConnection();
  if (connection.error) return connection;
  const removed = await callApi<unknown>(connection.data, "DELETE", `/api-keys/${encodeURIComponent(id.data)}`);
  if (removed.error) return removed;
  print(args, removed.data, () => `Deleted API key ${id.data}.`);
  return ok(null);
};

const activity = async (args: string[]): Promise<Result<null>> => {
  const id = singleArg(args, "Usage: toolway keys activity <id> [--json]");
  if (id.error) return id;
  const connection = resolveConnection();
  if (connection.error) return connection;
  const page = await callApi<Page<AuditEventView>>(
    connection.data,
    "GET",
    `/api-keys/${encodeURIComponent(id.data)}/activity`,
  );
  if (page.error) return page;
  print(args, page.data, () =>
    renderTable(ACTIVITY_COLUMNS, page.data.items as unknown as Record<string, unknown>[]),
  );
  return ok(null);
};

export const keysCommand: CommandRunner = (args) => runNoun("keys", { list, add, reveal, rm, activity }, args);
