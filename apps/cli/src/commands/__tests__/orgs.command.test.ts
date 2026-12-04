import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const home = mkdtempSync(join(tmpdir(), "toolway-orgs-"));
const cliEntry = join(import.meta.dir, "..", "..", "index.ts");

const orgs = [
  { id: "org_1", name: "Acme", slug: "acme", logo: null, role: "owner" },
  { id: "org_2", name: "Side Project", slug: "side-project", logo: null, role: "owner" },
];

let server: Bun.Server<undefined>;
const calls: { method: string; path: string; body: unknown }[] = [];

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: async (request) => {
      const { pathname } = new URL(request.url);
      const body = request.method === "GET" ? null : await request.json().catch(() => null);
      calls.push({ method: request.method, path: pathname, body });
      if (pathname === "/health") return new Response("ok");
      if (pathname === "/v1/organizations" && request.method === "GET")
        return Response.json({ data: orgs, error: null });
      if (pathname === "/v1/organizations" && request.method === "POST")
        return Response.json({ data: { id: "org_3", logo: null, role: "owner", ...(body as object) }, error: null });
      if (pathname === "/v1/organizations/org_2" && request.method === "PATCH")
        return Response.json({ data: { ...orgs[1], ...(body as object) }, error: null });
      if (pathname === "/v1/organizations/org_2" && request.method === "DELETE")
        return Response.json({ data: { organization: orgs[0], organizations: [orgs[0]] }, error: null });
      if (pathname === "/v1/cli/auth")
        return Response.json({
          data: {
            code: "ABCD",
            pollToken: "poll",
            verificationUrl: "http://example.test/approve",
            expiresAt: new Date(Date.now() + 60_000).toISOString(),
            intervalSeconds: 0,
          },
          error: null,
        });
      if (pathname === "/v1/cli/auth/poll")
        return Response.json({
          data: { status: "approved", apiKey: "tw_new_key", organizationName: "Side Project" },
          error: null,
        });
      return new Response("not found", { status: 404 });
    },
  });
});

afterAll(() => {
  server.stop(true);
});

const runCli = async (args: string[]) => {
  const proc = Bun.spawn(["bun", cliEntry, ...args], {
    env: {
      PATH: process.env.PATH ?? "",
      HOME: home,
      TOOLWAY_HOME: home,
      XDG_CONFIG_HOME: join(home, ".config"),
      TOOLWAY_URL: `http://127.0.0.1:${server.port}`,
      TOOLWAY_API_KEY: "tw_test_key",
      TOOLWAY_SKIP_KEYCHAIN: "1",
      NO_COLOR: "1",
    },
    stdin: "ignore",
    stdout: "pipe",
    stderr: "pipe",
  });
  const [exitCode, stdout, stderr] = await Promise.all([
    proc.exited,
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
  ]);
  return { exitCode, stdout, stderr };
};

describe("orgs command", () => {
  test("lists orgs as a table and as raw JSON", async () => {
    const table = await runCli(["orgs", "list"]);
    expect(table.exitCode).toBe(0);
    expect(table.stdout).toContain("Side Project");
    expect(table.stdout).toContain("side-project");

    const json = await runCli(["orgs", "list", "--json"]);
    expect(json.exitCode).toBe(0);
    expect(JSON.parse(json.stdout)).toEqual(orgs);
  });

  test("adds with a derived slug, and renames and removes by name", async () => {
    const added = await runCli(["orgs", "add", "New Team", "--json"]);
    expect(added.exitCode).toBe(0);
    expect(calls.find((call) => call.method === "POST")?.body).toEqual({ name: "New Team", slug: "new-team" });

    const renamed = await runCli(["orgs", "rename", "Side Project", "Hobby", "--json"]);
    expect(renamed.exitCode).toBe(0);
    expect(JSON.parse(renamed.stdout)).toMatchObject({ id: "org_2", name: "Hobby" });

    const removed = await runCli(["orgs", "rm", "side-project", "--yes"]);
    expect(removed.exitCode).toBe(0);
    expect(calls.some((call) => call.method === "DELETE" && call.path === "/v1/organizations/org_2")).toBe(true);
  });

  test("use signs in again for the named org", async () => {
    const used = await runCli(["orgs", "use", "Side Project", "--no-browser"]);
    expect(used.exitCode).toBe(0);
    expect(used.stdout).toContain("Signed in to Side Project");
    expect(calls.some((call) => call.path === "/v1/cli/auth")).toBe(true);
  });

  test("reports unknown orgs and usage mistakes", async () => {
    const unknown = await runCli(["orgs", "rm", "Nope", "--yes", "--json"]);
    expect(unknown.exitCode).toBe(1);
    expect(JSON.parse(unknown.stdout).error.code).toBe("NOT_FOUND");

    const usage = await runCli(["orgs", "rename", "Acme"]);
    expect(usage.exitCode).toBe(2);
  });
});
