import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const home = mkdtempSync(join(tmpdir(), "toolway-context-"));
const cliEntry = join(import.meta.dir, "..", "..", "index.ts");

const hit = { kind: "memory", slug: "deploy-notes", name: "Deploy notes", description: "", snippet: "zorbix deploy" };

let server: Bun.Server<undefined>;
const requests: { path: string; search: string; auth: string | null }[] = [];

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: (request) => {
      const url = new URL(request.url);
      requests.push({ path: url.pathname, search: url.search, auth: request.headers.get("authorization") });
      if (url.pathname === "/v1/context/search") {
        if (url.searchParams.get("query") === "boom") {
          return Response.json(
            { data: null, error: { code: "INTERNAL", status: 500, message: "boom" } },
            { status: 500 },
          );
        }
        return Response.json({ data: [hit], error: null });
      }
      if (url.pathname === "/v1/context/brief") {
        const client = url.searchParams.get("client") ?? "claude";
        return Response.json({
          data: { client, markdown: `# Brief for ${client}`, pinnedCount: 1, skillCount: 2 },
          error: null,
        });
      }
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

describe("context command", () => {
  test("search hits /context/search and renders a table or raw JSON", async () => {
    const human = await runCli(["context", "search", "zorbix", "deploy"]);
    expect(human.exitCode).toBe(0);
    expect(human.stdout).toContain("deploy-notes");
    expect(requests.at(-1)).toEqual({
      path: "/v1/context/search",
      search: "?query=zorbix%20deploy",
      auth: "Bearer tw_test_key",
    });

    const json = await runCli(["context", "search", "zorbix", "--json"]);
    expect(json.exitCode).toBe(0);
    expect(JSON.parse(json.stdout)).toEqual([hit]);
  });

  test("brief hits /context/brief and prints the brief text", async () => {
    const human = await runCli(["context", "brief", "--client", "codex"]);
    expect(human.exitCode).toBe(0);
    expect(human.stdout).toBe("# Brief for codex\n");
    expect(requests.at(-1)?.search).toBe("?client=codex");

    const json = await runCli(["context", "brief", "--json"]);
    expect(json.exitCode).toBe(0);
    expect(JSON.parse(json.stdout)).toEqual({
      client: "claude",
      markdown: "# Brief for claude",
      pinnedCount: 1,
      skillCount: 2,
    });
  });

  test("reports usage and API errors", async () => {
    expect((await runCli(["context", "search"])).exitCode).toBe(2);
    expect((await runCli(["context", "brief", "--client", "vim"])).exitCode).toBe(2);

    const failed = await runCli(["context", "search", "boom", "--json"]);
    expect(failed.exitCode).toBe(1);
    expect(JSON.parse(failed.stdout)).toEqual({ error: { code: "INTERNAL", message: "boom" } });
  });
});
