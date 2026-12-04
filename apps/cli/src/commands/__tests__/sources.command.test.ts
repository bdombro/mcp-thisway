import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const home = mkdtempSync(join(tmpdir(), "toolway-sources-"));
const cliEntry = join(import.meta.dir, "..", "..", "index.ts");

const source = {
  name: "docs",
  config: { kind: "mcp", url: "https://docs.example/mcp", headers: {} },
  status: "ok",
  error: null,
  toolCount: 2,
  enabled: true,
};

let server: Bun.Server<undefined>;
const calls: { method: string; path: string; body: unknown }[] = [];

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: async (request) => {
      const { pathname } = new URL(request.url);
      const text = await request.text();
      const body = text ? JSON.parse(text) : undefined;
      calls.push({ method: request.method, path: pathname, body });
      const route = `${request.method} ${pathname}`;
      if (route === "GET /v1/sources/missing") {
        return Response.json(
          { data: null, error: { code: "SOURCE_NOT_FOUND", status: 404, message: "Connection not found." } },
          { status: 404 },
        );
      }
      if (route === "GET /v1/sources") return Response.json({ data: [source], error: null });
      if (route === "POST /v1/sources/import")
        return Response.json({ data: { imported: ["alpha"], connected: [], skipped: [] }, error: null });
      if (route === "POST /v1/sources/detect-auth") return Response.json({ data: { auth: "oauth" }, error: null });
      if (route === "POST /v1/sources/docs/oauth")
        return Response.json({ data: { authorizationUrl: "https://auth.example/start" }, error: null });
      if (route === "DELETE /v1/sources/docs") return Response.json({ data: null, error: null });
      if (route === "POST /v1/sources/docs/accounts")
        return Response.json({ data: { ...source, name: "docs_work" }, error: null });
      if (["POST /v1/sources", "GET /v1/sources/docs", "PATCH /v1/sources/docs"].includes(route))
        return Response.json({ data: source, error: null });
      return new Response("not found", { status: 404 });
    },
  });
});

afterAll(() => {
  server.stop(true);
});

const runCli = async (args: string[], stdin?: string) => {
  const env: Record<string, string> = {
    PATH: process.env.PATH ?? "",
    HOME: home,
    TOOLWAY_HOME: home,
    XDG_CONFIG_HOME: join(home, ".config"),
    TOOLWAY_URL: `http://127.0.0.1:${server.port}`,
    TOOLWAY_API_KEY: "tw_test_key",
    TOOLWAY_SKIP_KEYCHAIN: "1",
    NO_COLOR: "1",
  };
  const proc = Bun.spawn(["bun", cliEntry, ...args], {
    env,
    stdin: stdin === undefined ? "ignore" : new TextEncoder().encode(stdin),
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

const lastCall = () => calls.at(-1);

describe("sources command", () => {
  test("lists as a table and gets as JSON", async () => {
    const list = await runCli(["sources", "list"]);
    expect(list.exitCode).toBe(0);
    expect(list.stdout).toContain("NAME");
    expect(list.stdout).toMatch(/docs\s+mcp\s+ok\s+2/);

    const get = await runCli(["sources", "get", "docs", "--json"]);
    expect(get.exitCode).toBe(0);
    expect(JSON.parse(get.stdout)).toEqual(source);
  });

  test("add posts mcpServers input to /sources/import and --url through detect-auth", async () => {
    const imported = await runCli(
      ["sources", "add", "--file", "-", "--json"],
      JSON.stringify({ mcpServers: { alpha: { url: "https://alpha.example/mcp" } } }),
    );
    expect(imported.exitCode).toBe(0);
    expect(lastCall()?.path).toBe("/v1/sources/import");
    expect(JSON.parse(imported.stdout)).toEqual({ imported: ["alpha"], connected: [], skipped: [] });

    calls.length = 0;
    const fromUrl = await runCli(["sources", "add", "docs", "--url", "https://docs.example/mcp"]);
    expect(fromUrl.exitCode).toBe(0);
    expect(calls.map(({ method, path }) => `${method} ${path}`)).toEqual([
      "POST /v1/sources/detect-auth",
      "POST /v1/sources",
    ]);
    expect(lastCall()?.body).toEqual({ name: "docs", config: { kind: "mcp", url: "https://docs.example/mcp" } });
  });

  test("edit prints the config without a file and patches with one", async () => {
    const shown = await runCli(["sources", "edit", "docs"]);
    expect(shown.exitCode).toBe(0);
    expect(JSON.parse(shown.stdout)).toEqual(source.config);

    const patched = await runCli(["sources", "edit", "docs", "--file", "-"], JSON.stringify({ url: "https://new/mcp" }));
    expect(patched.exitCode).toBe(0);
    expect(lastCall()).toEqual({ method: "PATCH", path: "/v1/sources/docs", body: { config: { url: "https://new/mcp" } } });
  });

  test("rm, login, and account hit their routes", async () => {
    const removed = await runCli(["sources", "rm", "docs", "--yes"]);
    expect(removed.exitCode).toBe(0);
    expect(lastCall()?.method).toBe("DELETE");

    calls.length = 0;
    const login = await runCli(["sources", "login", "docs", "--json"]);
    expect(login.exitCode).toBe(0);
    expect(calls.map(({ method, path }) => `${method} ${path}`)).toEqual([
      "POST /v1/sources/docs/oauth",
      "GET /v1/sources/docs",
    ]);

    const account = await runCli(["sources", "account", "docs", "work", "--json"]);
    expect(account.exitCode).toBe(0);
    expect(lastCall()).toEqual({ method: "POST", path: "/v1/sources/docs/accounts", body: { name: "work" } });
  });

  test("API errors exit 1 with the envelope and usage mistakes exit 2", async () => {
    const missing = await runCli(["sources", "get", "missing", "--json"]);
    expect(missing.exitCode).toBe(1);
    expect(JSON.parse(missing.stdout)).toEqual({
      error: { code: "SOURCE_NOT_FOUND", message: "Connection not found." },
    });

    const unknown = await runCli(["sources", "nope"]);
    expect(unknown.exitCode).toBe(2);
  });
});
