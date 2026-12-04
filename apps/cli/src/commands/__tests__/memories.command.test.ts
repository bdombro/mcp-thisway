import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const home = mkdtempSync(join(tmpdir(), "toolway-memories-"));
const cliEntry = join(import.meta.dir, "..", "..", "index.ts");

const memory = {
  slug: "alpha",
  name: "Alpha",
  description: "",
  type: "project",
  pinned: false,
  linkCount: 0,
  backlinkCount: 0,
  updatedAt: "2026-01-01T00:00:00.000Z",
};

let server: Bun.Server<undefined>;
const calls: { method: string; path: string; body: unknown }[] = [];

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: async (request) => {
      const url = new URL(request.url);
      const body = request.method === "POST" || request.method === "PATCH" ? await request.json() : null;
      calls.push({ method: request.method, path: `${url.pathname}${url.search}`, body });
      const route = `${request.method} ${url.pathname}`;
      if (route === "GET /v1/memories") return Response.json({ data: { items: [memory], total: 1, nextCursor: null }, error: null });
      if (route === "GET /v1/memories/alpha") return Response.json({ data: { ...memory, body: "hi" }, error: null });
      if (route === "GET /v1/memories/alpha/versions") {
        return Response.json({ data: [{ id: 1, name: "Alpha", description: "", body: "hi", createdAt: "x" }], error: null });
      }
      if (route === "POST /v1/memories" || route === "PATCH /v1/memories/alpha") {
        return Response.json({ data: { ...memory, body: "hi" }, error: null });
      }
      if (route === "DELETE /v1/memories/alpha") return Response.json({ data: null, error: null });
      if (route === "POST /v1/memories/import") {
        return Response.json({ data: { imported: 1, written: 1, skipped: [], unchanged: [] }, error: null });
      }
      return Response.json({ data: null, error: { code: "NOT_FOUND", status: 404, message: "Memory not found" } }, { status: 404 });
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

describe("memories command", () => {
  test("reads list, get and versions", async () => {
    const listed = await runCli(["memories", "list", "--query", "al"]);
    expect(listed.exitCode).toBe(0);
    expect(listed.stdout).toContain("SLUG");
    expect(listed.stdout).toContain("alpha");
    expect(calls.at(-1)?.path).toBe("/v1/memories?query=al");

    const json = await runCli(["memories", "get", "alpha", "--json"]);
    expect(json.exitCode).toBe(0);
    expect(JSON.parse(json.stdout)).toEqual({ ...memory, body: "hi" });

    const versions = await runCli(["memories", "versions", "alpha"]);
    expect(versions.exitCode).toBe(0);
    expect(calls.at(-1)?.path).toBe("/v1/memories/alpha/versions");
  });

  test("writes add, edit, rm and import", async () => {
    const added = await runCli(["memories", "add", "alpha", "-"], '{"name":"Alpha","type":"project","body":"hi"}');
    expect(added.exitCode).toBe(0);
    expect(calls.at(-1)).toEqual({
      method: "POST",
      path: "/v1/memories",
      body: { name: "Alpha", type: "project", body: "hi", slug: "alpha" },
    });

    const file = join(home, "edit.json");
    writeFileSync(file, '{"pinned":true}');
    const edited = await runCli(["memories", "edit", "alpha", "--file", file]);
    expect(edited.exitCode).toBe(0);
    expect(calls.at(-1)).toEqual({ method: "PATCH", path: "/v1/memories/alpha", body: { pinned: true } });

    const removed = await runCli(["memories", "rm", "alpha", "--yes"]);
    expect(removed.exitCode).toBe(0);
    expect(calls.at(-1)?.method).toBe("DELETE");

    const imported = await runCli(["memories", "import", "-", "--json"], `[${JSON.stringify(memory)}]`);
    expect(imported.exitCode).toBe(0);
    expect(calls.at(-1)?.body).toEqual({ memories: [memory] });
    expect(JSON.parse(imported.stdout)).toEqual({ imported: 1, written: 1, skipped: [], unchanged: [] });
  });

  test("returns API errors and usage errors", async () => {
    const missing = await runCli(["memories", "get", "nope", "--json"]);
    expect(missing.exitCode).toBe(1);
    expect(JSON.parse(missing.stdout)).toEqual({ error: { code: "NOT_FOUND", message: "Memory not found" } });

    const usage = await runCli(["memories", "add", "alpha"]);
    expect(usage.exitCode).toBe(2);
  });
});
