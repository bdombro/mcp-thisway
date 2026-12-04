import { basename, isAbsolute } from "node:path";
import { type ParseArgsOptionsConfig, parseArgs, stripVTControlCharacters } from "node:util";
import {
  attempt,
  attemptSync,
  fail,
  ok,
  type Page,
  type Result,
  SKILL_DOCUMENT_LIMIT,
  type SkillFileView,
  type SkillListItemView,
  type SkillView,
  skillDocumentFilenameSchema,
} from "@toolway/shared";
import type { CommandRunner } from "@/constants/commands.constants";
import { printJson, wantsJson } from "@/lib/json-output";
import { runMenu } from "@/lib/menu";
import { confirmRemoval, type NounVerbs, runNoun } from "@/lib/noun";
import { renderDetail, renderTable } from "@/lib/table";
import { interactive } from "@/lib/terminal";
import { resolveConnection } from "@/services/config.service";
import {
  callApi,
  discoverGithubSkills,
  installGithubSkill,
  uploadSkill,
} from "@/services/toolway-api.service";

const USAGE = {
  list: "Usage: toolway skills list [--query <text>] [--limit <n>] [--cursor <n>] [--json]",
  get: "Usage: toolway skills get <slug> [--json]",
  files: "Usage: toolway skills files <slug> [--path <file>] [--json]",
  edit: "Usage: toolway skills edit <slug> (--file <path> | -) [--json]",
  rm: "Usage: toolway skills rm <slug> [--yes] [--json]",
  install: "Usage: toolway skills install <owner/repo, URL or .md/.txt file> [--skill <name or path> | --list] [--json]",
};

/** Parsed verb args. */
type ParsedArgs = {
  /** Positional args after the verb. */
  positionals: string[];
  /** String flag values by option name. */
  strings: Record<string, string | undefined>;
  /** Boolean flags by option name. */
  flags: Record<string, boolean | undefined>;
};

/** Parse verb args with the shared --json/--yes flags plus verb-specific options. */
const parse = (
  args: string[],
  options: ParseArgsOptionsConfig,
  usage: string,
  positionals: number,
): Result<ParsedArgs> => {
  const parsed = attemptSync(
    () =>
      parseArgs({
        args,
        allowPositionals: true,
        options: { ...options, json: { type: "boolean" }, yes: { type: "boolean", short: "y" } },
      }),
    "USAGE",
  );
  if (parsed.error || parsed.data.positionals.length !== positionals) return fail("USAGE", usage);
  const strings: ParsedArgs["strings"] = {};
  const flags: ParsedArgs["flags"] = {};
  for (const [key, value] of Object.entries(parsed.data.values)) {
    if (typeof value === "string") strings[key] = value;
    else if (typeof value === "boolean") flags[key] = value;
  }
  return ok({ positionals: parsed.data.positionals, strings, flags });
};

const skillPath = (slug: string) => `/skills/${encodeURIComponent(slug)}`;

const list = async (args: string[]): Promise<Result<null>> => {
  const parsed = parse(args, { query: { type: "string" }, limit: { type: "string" }, cursor: { type: "string" } }, USAGE.list, 0);
  if (parsed.error) return parsed;
  const connection = resolveConnection();
  if (connection.error) return connection;
  const params = new URLSearchParams();
  for (const key of ["query", "limit", "cursor"] as const) {
    const value = parsed.data.strings[key];
    if (value !== undefined) params.set(key, value);
  }
  const query = params.size ? `?${params}` : "";
  const page = await callApi<Page<SkillListItemView>>(connection.data, "GET", `/skills${query}`);
  if (page.error) return page;
  if (wantsJson(args)) printJson(page.data);
  else {
    console.log(
      renderTable(
        [
          { key: "slug", label: "SLUG" },
          { key: "name", label: "NAME" },
          { key: "enabled", label: "ENABLED" },
          { key: "fileCount", label: "FILES" },
          { key: "updatedAt", label: "UPDATED" },
        ],
        page.data.items as unknown as Record<string, unknown>[],
      ),
    );
    if (page.data.nextCursor !== null) console.log(`More results: --cursor ${page.data.nextCursor}`);
  }
  return ok(null);
};

const get = async (args: string[]): Promise<Result<null>> => {
  const parsed = parse(args, {}, USAGE.get, 1);
  if (parsed.error) return parsed;
  const connection = resolveConnection();
  if (connection.error) return connection;
  const skill = await callApi<SkillView>(connection.data, "GET", skillPath(parsed.data.positionals[0] as string));
  if (skill.error) return skill;
  if (wantsJson(args)) printJson(skill.data);
  else {
    const { body, files, ...fields } = skill.data;
    console.log(renderDetail({ ...fields, files: files.map((file) => file.path).join(", ") }));
    if (body) console.log(`\n${body}`);
  }
  return ok(null);
};

const files = async (args: string[]): Promise<Result<null>> => {
  const parsed = parse(args, { path: { type: "string" } }, USAGE.files, 1);
  if (parsed.error) return parsed;
  const connection = resolveConnection();
  if (connection.error) return connection;
  const slug = parsed.data.positionals[0] as string;
  const { path } = parsed.data.strings;
  if (path !== undefined) {
    const file = await callApi<SkillFileView>(
      connection.data,
      "GET",
      `${skillPath(slug)}/files?${new URLSearchParams({ path })}`,
    );
    if (file.error) return file;
    if (wantsJson(args)) printJson(file.data);
    else process.stdout.write(file.data.content.endsWith("\n") ? file.data.content : `${file.data.content}\n`);
    return ok(null);
  }
  const skill = await callApi<SkillView>(connection.data, "GET", skillPath(slug));
  if (skill.error) return skill;
  if (wantsJson(args)) printJson(skill.data.files);
  else
    console.log(
      renderTable(
        [
          { key: "path", label: "PATH" },
          { key: "size", label: "SIZE" },
        ],
        skill.data.files as unknown as Record<string, unknown>[],
      ),
    );
  return ok(null);
};

const edit = async (args: string[]): Promise<Result<null>> => {
  // "-" reads stdin; drop it so it isn't counted as a positional.
  const stdin = args.includes("-");
  const parsed = parse(
    args.filter((value) => value !== "-"),
    { file: { type: "string", short: "f" } },
    USAGE.edit,
    1,
  );
  if (parsed.error) return parsed;
  const { file } = parsed.data.strings;
  if (stdin === (file !== undefined)) return fail("USAGE", USAGE.edit);
  const slug = parsed.data.positionals[0] as string;

  const text = await attempt(() => (stdin ? Bun.stdin.text() : Bun.file(file as string).text()), "INVALID_INPUT");
  if (text.error) return text;
  // A JSON object patches fields (name, description, body, enabled, files); anything else replaces the body.
  const json = attemptSync(() => JSON.parse(text.data) as unknown, "INVALID_INPUT");
  const patch =
    !json.error && json.data !== null && typeof json.data === "object" && !Array.isArray(json.data)
      ? json.data
      : { body: text.data };

  const connection = resolveConnection();
  if (connection.error) return connection;
  const updated = await callApi<SkillView>(connection.data, "PATCH", skillPath(slug), patch);
  if (updated.error) return updated;
  if (wantsJson(args)) printJson(updated.data);
  else console.log(`Updated ${updated.data.slug}.`);
  return ok(null);
};

const rm = async (args: string[]): Promise<Result<null>> => {
  const parsed = parse(args, {}, USAGE.rm, 1);
  if (parsed.error) return parsed;
  const slug = parsed.data.positionals[0] as string;
  const confirmed = await confirmRemoval(args, `Remove skill ${slug}?`);
  if (confirmed.error) return confirmed;
  const connection = resolveConnection();
  if (connection.error) return connection;
  const removed = await callApi<unknown>(connection.data, "DELETE", skillPath(slug));
  if (removed.error) return removed;
  if (wantsJson(args)) printJson(removed.data);
  else console.log(`Removed ${slug}.`);
  return ok(null);
};

const install = async (args: string[]): Promise<Result<null>> => {
  const parsed = parse(args, { skill: { type: "string", short: "s" }, list: { type: "boolean" } }, USAGE.install, 1);
  if (parsed.error) return parsed;
  const [source] = parsed.data.positionals as [string];
  const { skill } = parsed.data.strings;
  const listOnly = parsed.data.flags.list;
  if (listOnly && skill) return fail("USAGE", USAGE.install);

  const connection = resolveConnection();
  if (connection.error) return connection;
  const filename = basename(source);
  const local =
    source.startsWith(".") ||
    isAbsolute(source) ||
    (!source.includes("/") && skillDocumentFilenameSchema.safeParse(filename).success);
  if (local) {
    if (listOnly || skill || !skillDocumentFilenameSchema.safeParse(filename).success) return fail("USAGE", USAGE.install);
    const file = Bun.file(source);
    if (!(await file.exists()) || file.size === 0 || file.size > SKILL_DOCUMENT_LIMIT)
      return fail("INVALID_INPUT", "Choose a readable Markdown or TXT file up to 200 KB.");
    const decoded = await attempt(
      async () => new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer()),
      "INVALID_INPUT",
    );
    if (decoded.error) return decoded;
    const installed = await uploadSkill(connection.data, filename, decoded.data);
    if (installed.error) return installed;
    printInstalled(installed.data, args);
    return ok(null);
  }
  let selected = skill;
  if (!selected) {
    const discovered = await discoverGithubSkills(connection.data, source);
    if (discovered.error) return discovered;
    const candidates = discovered.data;
    if (listOnly) {
      if (wantsJson(args)) printJson(candidates);
      else
        console.log(
          renderTable(
            [
              { key: "name", label: "NAME" },
              { key: "path", label: "PATH" },
            ],
            candidates as unknown as Record<string, unknown>[],
          ),
        );
      return ok(null);
    }
    if (!candidates.length) return fail("SKILL_NOT_FOUND", "No SKILL.md was found in this repository.");
    if (candidates.length === 1) selected = candidates[0]?.path;
    else {
      if (!interactive || wantsJson(args))
        return fail("INVALID_INPUT", "This repository has multiple skills. Use --list and select one with --skill.");
      const choice = await runMenu(candidates.map(({ name, path }) => ({ id: path, label: name, summary: path })));
      if (!choice) return ok(null);
      selected = choice.id;
    }
  }

  const installed = await installGithubSkill(connection.data, source, selected);
  if (installed.error) return installed;
  printInstalled(installed.data, args);
  return ok(null);
};

const printInstalled = (skill: SkillView, args: string[]) => {
  if (wantsJson(args)) printJson(skill);
  else console.log(`Installed ${stripVTControlCharacters(skill.name).replace(/\s+/g, " ")} (${skill.slug}) to toolway.`);
};

const verbs: NounVerbs = { list, get, files, edit, rm, install };

export const skillsCommand: CommandRunner = (args) => runNoun("skills", verbs, args);
