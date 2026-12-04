import { parseArgs } from "node:util";
import { attemptSync, fail, type MeView, ok, type OrganizationView, type Result } from "@toolway/shared";
import { loginCommand } from "@/commands/login.command";
import type { CommandRunner } from "@/constants/commands.constants";
import { NO_BROWSER_FLAG } from "@/constants/cli.constants";
import { printJson, wantsJson } from "@/lib/json-output";
import { confirmRemoval, runNoun } from "@/lib/noun";
import { renderDetail, renderTable } from "@/lib/table";
import { bold, mark } from "@/lib/terminal";
import { resolveConnection } from "@/services/config.service";
import { callApi } from "@/services/toolway-api.service";
import type { Connection } from "@/types/config.types";

const COLUMNS = [
  { key: "name", label: "Name" },
  { key: "slug", label: "Slug" },
  { key: "role", label: "Role" },
  { key: "id", label: "ID" },
];

const parse = (args: string[], usage: string) => {
  const parsed = attemptSync(
    () =>
      parseArgs({
        args,
        allowPositionals: true,
        options: {
          json: { type: "boolean" },
          yes: { type: "boolean" },
          slug: { type: "string" },
          "no-browser": { type: "boolean" },
        },
      }),
    "USAGE",
  );
  return parsed.error ? fail("USAGE", usage) : parsed;
};

// Accept an org's name, slug, or id since humans type names but ids are unambiguous.
const resolveOrg = async (connection: Connection, name: string): Promise<Result<OrganizationView>> => {
  const listed = await callApi<OrganizationView[]>(connection, "GET", "/organizations");
  if (listed.error) return listed;
  const found =
    listed.data.find((org) => org.id === name) ??
    listed.data.find((org) => org.name === name) ??
    listed.data.find((org) => org.slug === name);
  return found ? ok(found) : fail("NOT_FOUND", `No organization named "${name}".`);
};

const slugify = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

const printOrg = (args: string[], org: OrganizationView) => {
  if (wantsJson(args)) printJson(org);
  else console.log(renderDetail({ ...org }));
};

const list = async (args: string[]): Promise<Result<null>> => {
  const connection = resolveConnection();
  if (connection.error) return connection;
  const listed = await callApi<OrganizationView[]>(connection.data, "GET", "/organizations");
  if (listed.error) return listed;
  if (wantsJson(args)) printJson(listed.data);
  else console.log(renderTable(COLUMNS, listed.data.map((org) => ({ ...org }))));
  return ok(null);
};

const add = async (args: string[]): Promise<Result<null>> => {
  const usage = "Usage: toolway orgs add <name> [--slug <slug>] [--json]";
  const parsed = parse(args, usage);
  if (parsed.error) return parsed;
  const [name] = parsed.data.positionals;
  if (!name || parsed.data.positionals.length > 1) return fail("USAGE", usage);
  const connection = resolveConnection();
  if (connection.error) return connection;
  const created = await callApi<OrganizationView>(connection.data, "POST", "/organizations", {
    name,
    slug: parsed.data.values.slug ?? slugify(name),
  });
  if (created.error) return created;
  printOrg(args, created.data);
  return ok(null);
};

const rename = async (args: string[]): Promise<Result<null>> => {
  const usage = "Usage: toolway orgs rename <name> <new-name> [--json]";
  const parsed = parse(args, usage);
  if (parsed.error) return parsed;
  const [name, next] = parsed.data.positionals;
  if (!name || !next || parsed.data.positionals.length > 2) return fail("USAGE", usage);
  const connection = resolveConnection();
  if (connection.error) return connection;
  const org = await resolveOrg(connection.data, name);
  if (org.error) return org;
  const updated = await callApi<OrganizationView>(
    connection.data,
    "PATCH",
    `/organizations/${encodeURIComponent(org.data.id)}`,
    { name: next },
  );
  if (updated.error) return updated;
  printOrg(args, updated.data);
  return ok(null);
};

const rm = async (args: string[]): Promise<Result<null>> => {
  const usage = "Usage: toolway orgs rm <name> [--yes] [--json]";
  const parsed = parse(args, usage);
  if (parsed.error) return parsed;
  const [name] = parsed.data.positionals;
  if (!name || parsed.data.positionals.length > 1) return fail("USAGE", usage);
  const connection = resolveConnection();
  if (connection.error) return connection;
  const org = await resolveOrg(connection.data, name);
  if (org.error) return org;
  const confirmed = await confirmRemoval(args, `Delete organization ${org.data.name} and all its sources?`);
  if (confirmed.error) return confirmed;
  const removed = await callApi<MeView>(
    connection.data,
    "DELETE",
    `/organizations/${encodeURIComponent(org.data.id)}`,
  );
  if (removed.error) return removed;
  if (wantsJson(args)) printJson(removed.data);
  else console.log(`${mark.ok} Deleted ${bold(org.data.name)}`);
  return ok(null);
};

// Keys are per-org and the browser approval picks the org, so switching means signing in again.
const use = async (args: string[]): Promise<Result<null>> => {
  const usage = "Usage: toolway orgs use <name> [--no-browser]";
  const parsed = parse(args, usage);
  if (parsed.error) return parsed;
  const [name] = parsed.data.positionals;
  if (!name || parsed.data.positionals.length > 1) return fail("USAGE", usage);
  const connection = resolveConnection();
  if (connection.error) return connection;
  const org = await resolveOrg(connection.data, name);
  if (org.error) return org;
  console.log(`${mark.step} Approve the login with ${bold(org.data.name)} selected.`);
  return loginCommand(parsed.data.values["no-browser"] ? [NO_BROWSER_FLAG] : []);
};

export const orgsCommand: CommandRunner = (args) => runNoun("orgs", { list, add, rename, rm, use }, args);
