import { parseArgs } from "node:util";
import { attemptSync, type CatalogView, fail, ok, type Result, type SourceView } from "@toolway/shared";
import type { CommandRunner } from "@/constants/commands.constants";
import { printJson, wantsJson } from "@/lib/json-output";
import { runNoun } from "@/lib/noun";
import { renderDetail, renderTable } from "@/lib/table";
import { resolveConnection } from "@/services/config.service";
import { callApi } from "@/services/toolway-api.service";

const SEARCH_USAGE = "Usage: toolway catalog search [query] [--json]";
const INSTALL_USAGE = "Usage: toolway catalog install <id> [--token <token>] [--name <name>] [--json]";

const print = (text: string) => {
  process.stdout.write(text.endsWith("\n") ? text : `${text}\n`);
};

const search = async (args: string[]): Promise<Result<null>> => {
  const parsed = attemptSync(
    () => parseArgs({ args, allowPositionals: true, options: { json: { type: "boolean" } } }),
    "USAGE",
  );
  if (parsed.error || parsed.data.positionals.length > 1) return fail("USAGE", SEARCH_USAGE);
  const query = parsed.data.positionals[0];

  const connection = resolveConnection();
  if (connection.error) return connection;
  const path = query ? `/catalog?${new URLSearchParams({ query })}` : "/catalog";
  const result = await callApi<CatalogView>(connection.data, "GET", path);
  if (result.error) return result;

  if (wantsJson(args)) {
    printJson(result.data);
    return ok(null);
  }
  const rows = result.data.sections.flatMap((section) =>
    section.items.map((item) => ({
      id: item.id,
      name: item.name,
      section: section.id,
      auth: item.auth,
      installed: item.installed ? (item.sourceName ?? "yes") : "",
    })),
  );
  print(
    renderTable(
      [
        { key: "id", label: "ID" },
        { key: "name", label: "NAME" },
        { key: "section", label: "SECTION" },
        { key: "auth", label: "AUTH" },
        { key: "installed", label: "INSTALLED" },
      ],
      rows,
    ),
  );
  return ok(null);
};

const install = async (args: string[]): Promise<Result<null>> => {
  const parsed = attemptSync(
    () =>
      parseArgs({
        args,
        allowPositionals: true,
        options: { json: { type: "boolean" }, token: { type: "string" }, name: { type: "string" } },
      }),
    "USAGE",
  );
  if (parsed.error || parsed.data.positionals.length !== 1) return fail("USAGE", INSTALL_USAGE);
  const { positionals, values } = parsed.data;

  const connection = resolveConnection();
  if (connection.error) return connection;
  const result = await callApi<SourceView>(connection.data, "POST", "/catalog/install", {
    id: positionals[0],
    token: values.token,
    name: values.name,
  });
  if (result.error) return result;

  if (wantsJson(args)) {
    printJson(result.data);
    return ok(null);
  }
  const { name, status, toolCount, auth, error } = result.data;
  print(renderDetail({ name, status, toolCount, auth, error }));
  return ok(null);
};

export const catalogCommand: CommandRunner = (args) => runNoun("catalog", { search, install }, args);
