import { parseArgs } from "node:util";
import {
  attemptSync,
  fail,
  type ImportResultView,
  type MemoryListItemView,
  type MemoryVersionView,
  type MemoryView,
  ok,
  type Page,
  type Result,
} from "@toolway/shared";
import type { CommandRunner } from "@/constants/commands.constants";
import { printJson, wantsJson } from "@/lib/json-output";
import { confirmRemoval, runNoun } from "@/lib/noun";
import { renderDetail, renderTable } from "@/lib/table";
import { resolveConnection } from "@/services/config.service";
import { callApi } from "@/services/toolway-api.service";

const USAGE = {
  list: "Usage: toolway memories list [--query <text>] [--json]",
  get: "Usage: toolway memories get <slug> [--json]",
  versions: "Usage: toolway memories versions <slug> [--json]",
  add: "Usage: toolway memories add <slug> (--file <path> | -) [--json]",
  edit: "Usage: toolway memories edit <slug> (--file <path> | -) [--json]",
  rm: "Usage: toolway memories rm <slug> [--yes] [--json]",
  import: "Usage: toolway memories import (--file <path> | -) [--json]",
};

const parseFlags = (args: string[]) =>
  attemptSync(
    () =>
      parseArgs({
        args,
        allowPositionals: true,
        options: {
          file: { type: "string" },
          json: { type: "boolean" },
          query: { type: "string" },
          yes: { type: "boolean" },
        },
      }),
    "USAGE",
  );

// Read a JSON object or array from --file <path> or stdin ("-").
const readInput = async (file: string | undefined, positionals: string[]): Promise<Result<unknown>> => {
  const fromStdin = positionals.includes("-");
  if (Boolean(file) === fromStdin) return fail("USAGE", "Pass either --file <path> or - for stdin.");
  const text = file ? await Bun.file(file).text() : await Bun.stdin.text();
  const parsed = attemptSync<unknown>(() => JSON.parse(text), "INVALID_INPUT");
  if (parsed.error) return fail("INVALID_INPUT", `Invalid JSON input: ${parsed.error.message}`);
  return ok(parsed.data);
};

const asObject = (value: unknown): Result<Record<string, unknown>> =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? ok(value as Record<string, unknown>)
    : fail("INVALID_INPUT", "Memory input must be a JSON object.");

const print = (args: string[], data: unknown, human: () => string) => {
  if (wantsJson(args)) printJson(data);
  else process.stdout.write(`${human()}\n`);
  return ok(null);
};

const slugPath = (slug: string) => `/memories/${encodeURIComponent(slug)}`;

const list = async (args: string[]): Promise<Result<null>> => {
  const flags = parseFlags(args);
  if (flags.error || flags.data.positionals.length) return fail("USAGE", USAGE.list);
  const connection = resolveConnection();
  if (connection.error) return connection;
  const query = flags.data.values.query;
  const path = query ? `/memories?query=${encodeURIComponent(query)}` : "/memories";
  const result = await callApi<Page<MemoryListItemView>>(connection.data, "GET", path);
  if (result.error) return result;
  return print(args, result.data, () =>
    renderTable(
      [
        { key: "slug", label: "SLUG" },
        { key: "name", label: "NAME" },
        { key: "type", label: "TYPE" },
        { key: "pinned", label: "PINNED" },
        { key: "updatedAt", label: "UPDATED" },
      ],
      result.data.items as unknown as Record<string, unknown>[],
    ),
  );
};

const get = async (args: string[]): Promise<Result<null>> => {
  const flags = parseFlags(args);
  const slug = flags.data?.positionals[0];
  if (flags.error || !slug || flags.data.positionals.length !== 1) return fail("USAGE", USAGE.get);
  const connection = resolveConnection();
  if (connection.error) return connection;
  const result = await callApi<MemoryView>(connection.data, "GET", slugPath(slug));
  if (result.error) return result;
  return print(args, result.data, () => renderDetail(result.data as unknown as Record<string, unknown>));
};

const versions = async (args: string[]): Promise<Result<null>> => {
  const flags = parseFlags(args);
  const slug = flags.data?.positionals[0];
  if (flags.error || !slug || flags.data.positionals.length !== 1) return fail("USAGE", USAGE.versions);
  const connection = resolveConnection();
  if (connection.error) return connection;
  const result = await callApi<MemoryVersionView[]>(connection.data, "GET", `${slugPath(slug)}/versions`);
  if (result.error) return result;
  return print(args, result.data, () =>
    renderTable(
      [
        { key: "id", label: "ID" },
        { key: "name", label: "NAME" },
        { key: "createdAt", label: "CREATED" },
      ],
      result.data as unknown as Record<string, unknown>[],
    ),
  );
};

const add = async (args: string[]): Promise<Result<null>> => {
  const flags = parseFlags(args);
  const [slug, ...rest] = flags.data?.positionals ?? [];
  if (flags.error || !slug || slug === "-" || rest.some((value) => value !== "-")) return fail("USAGE", USAGE.add);
  const input = await readInput(flags.data.values.file, rest);
  if (input.error) return input.error.code === "USAGE" ? fail("USAGE", USAGE.add) : input;
  const fields = asObject(input.data);
  if (fields.error) return fields;
  const connection = resolveConnection();
  if (connection.error) return connection;
  const result = await callApi<MemoryView>(connection.data, "POST", "/memories", { ...fields.data, slug });
  if (result.error) return result;
  return print(args, result.data, () => `Added memory ${slug}.`);
};

const edit = async (args: string[]): Promise<Result<null>> => {
  const flags = parseFlags(args);
  const [slug, ...rest] = flags.data?.positionals ?? [];
  if (flags.error || !slug || slug === "-" || rest.some((value) => value !== "-")) return fail("USAGE", USAGE.edit);
  const input = await readInput(flags.data.values.file, rest);
  if (input.error) return input.error.code === "USAGE" ? fail("USAGE", USAGE.edit) : input;
  const fields = asObject(input.data);
  if (fields.error) return fields;
  const connection = resolveConnection();
  if (connection.error) return connection;
  const result = await callApi<MemoryView>(connection.data, "PATCH", slugPath(slug), fields.data);
  if (result.error) return result;
  return print(args, result.data, () => `Updated memory ${slug}.`);
};

const rm = async (args: string[]): Promise<Result<null>> => {
  const flags = parseFlags(args);
  const slug = flags.data?.positionals[0];
  if (flags.error || !slug || flags.data.positionals.length !== 1) return fail("USAGE", USAGE.rm);
  const confirmed = await confirmRemoval(args, `Remove memory ${slug}?`);
  if (confirmed.error) return confirmed;
  const connection = resolveConnection();
  if (connection.error) return connection;
  const result = await callApi<unknown>(connection.data, "DELETE", slugPath(slug));
  if (result.error) return result;
  return print(args, result.data, () => `Removed memory ${slug}.`);
};

const importMemories = async (args: string[]): Promise<Result<null>> => {
  const flags = parseFlags(args);
  const positionals = flags.data?.positionals ?? [];
  if (flags.error || positionals.some((value) => value !== "-")) return fail("USAGE", USAGE.import);
  const input = await readInput(flags.data.values.file, positionals);
  if (input.error) return input.error.code === "USAGE" ? fail("USAGE", USAGE.import) : input;
  // Accept a bare array of memories or the route's { memories } body.
  const body = Array.isArray(input.data) ? { memories: input.data } : input.data;
  const connection = resolveConnection();
  if (connection.error) return connection;
  const result = await callApi<ImportResultView>(connection.data, "POST", "/memories/import", body);
  if (result.error) return result;
  return print(args, result.data, () => renderDetail(result.data as unknown as Record<string, unknown>));
};

export const memoriesCommand: CommandRunner = (args) =>
  runNoun("memories", { list, get, versions, add, edit, rm, import: importMemories }, args);
