import { parseArgs } from "node:util";
import {
  attemptSync,
  type ContextBriefView,
  type ContextHitView,
  contextClientSchema,
  fail,
  ok,
  type Result,
} from "@toolway/shared";
import type { CommandRunner } from "@/constants/commands.constants";
import { printJson, wantsJson } from "@/lib/json-output";
import { runNoun } from "@/lib/noun";
import { renderTable } from "@/lib/table";
import { resolveConnection } from "@/services/config.service";
import { callApi } from "@/services/toolway-api.service";

const SEARCH_USAGE = "Usage: toolway context search <query> [--json]";
const BRIEF_USAGE = `Usage: toolway context brief [--client ${contextClientSchema.options.join("|")}] [--json]`;

const search = async (args: string[]): Promise<Result<null>> => {
  const parsed = attemptSync(
    () => parseArgs({ args, allowPositionals: true, options: { json: { type: "boolean" } } }),
    "USAGE",
  );
  if (parsed.error) return fail("USAGE", SEARCH_USAGE);
  const query = parsed.data.positionals.join(" ").trim();
  if (!query) return fail("USAGE", SEARCH_USAGE);

  const connection = resolveConnection();
  if (connection.error) return connection;
  const hits = await callApi<ContextHitView[]>(
    connection.data,
    "GET",
    `/context/search?query=${encodeURIComponent(query)}`,
  );
  if (hits.error) return hits;

  if (wantsJson(args)) printJson(hits.data);
  else
    process.stdout.write(
      `${renderTable(
        [
          { key: "kind", label: "KIND" },
          { key: "slug", label: "SLUG" },
          { key: "name", label: "NAME" },
          { key: "snippet", label: "SNIPPET" },
        ],
        hits.data.map((hit) => ({ ...hit })),
      )}\n`,
    );
  return ok(null);
};

const brief = async (args: string[]): Promise<Result<null>> => {
  const parsed = attemptSync(
    () => parseArgs({ args, options: { client: { type: "string" }, json: { type: "boolean" } } }),
    "USAGE",
  );
  if (parsed.error) return fail("USAGE", BRIEF_USAGE);
  const client = parsed.data.values.client;
  if (client !== undefined && !contextClientSchema.safeParse(client).success) return fail("USAGE", BRIEF_USAGE);

  const connection = resolveConnection();
  if (connection.error) return connection;
  const query = client === undefined ? "" : `?client=${encodeURIComponent(client)}`;
  const result = await callApi<ContextBriefView>(connection.data, "GET", `/context/brief${query}`);
  if (result.error) return result;

  if (wantsJson(args)) printJson(result.data);
  else {
    const { markdown } = result.data;
    process.stdout.write(markdown.endsWith("\n") ? markdown : `${markdown}\n`);
  }
  return ok(null);
};

export const contextCommand: CommandRunner = (args) => runNoun("context", { search, brief }, args);
