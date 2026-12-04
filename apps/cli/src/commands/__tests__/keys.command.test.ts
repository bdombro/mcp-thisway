import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const home = mkdtempSync(join(tmpdir(), "toolway-keys-"));
const cliEntry = join(import.meta.dir, "..", "..", "index.ts");

const key = {
  id: "key_1",
  name: "Laptop",
  start: "tw_ab",
  createdAt: "2026-01-01T00:00:00.000Z",
  lastRequest: null,
  recoverable: true,
};

let server: Bun.Server<undefined>;
const calls: { method: string; path: string; body: unknown }[] = [];

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: async (request) => {
      const { pathname } = new URL(request.url);
      const body = request.method === "POST" ? await request.json() : undefined;
      calls.push({ method: request.method, path: pathname, body });
      const route = `${request.method} ${pathname}`;
      if (route === "GET /v1/api-keys") return Response.json({ data: [key], error: null });
      if (route === "POST /v1/api-keys") {
        return Response.json({ data: { ...key, name: (body as { name: string }).name, key: "tw_new" }, error: null });
      }
      if (route === "GET /v1/api-keys/key_1/reveal") return Response.json({ data: { key: "tw_secret" }, error: null });
      if (route === "GET /v1/api-keys/key_1/activity") {
        return Response.json({
          data: {
            items: [
              {
                id: "ev_1",
                kind: "http",
                action: "GET /v1/tools",
                ok: true,
                durationMs: 4,
                ip: null,
                createdAt: "2026-01-02T00:00:00.000Z",
              },
            ],
            total: 1,
            nextCursor: null,
          },
          error: null,
        });
      }
      if (route === "DELETE /v1/api-keys/key_1") return Response.json({ data: null, error: null });
      if (route === "GET /v1/api-keys/missing/reveal") {
        return Response.json(
          { data: null, error: { code: "NOT_FOUND", status: 404, message: "Key not found." } },
          { status: 404 },
        );
      }
      return new Response("not found", { status: 404 });
    },
  });
});

afterAll(() => {
  server.stop(true);
});

const runCli = async (args: string[]) => {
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
  const proc = Bun.spawn(["bun", cliEntry, ...args], { env, stdin: "ignore", stdout: "pipe", stderr: "pipe" });
  const [exitCode, stdout, stderr] = await Promise.all([
    proc.exited,
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
  ]);
  return { exitCode, stdout, stderr };
};

describe("keys command", () => {
  test("lists, adds, reveals, shows activity and removes keys over /api-keys routes", async () => {
    const listed = await runCli(["keys", "list"]);
    expect(listed.exitCode).toBe(0);
    expect(listed.stdout).toContain("key_1");
    expect(listed.stdout).toContain("Laptop");

    const added = await runCli(["keys", "add", "CI", "--json"]);
    expect(added.exitCode).toBe(0);
    expect(JSON.parse(added.stdout)).toMatchObject({ name: "CI", key: "tw_new" });
    expect(calls.find((call) => call.method === "POST")?.body).toEqual({ name: "CI" });

    const revealed = await runCli(["keys", "reveal", "key_1"]);
    expect(revealed.exitCode).toBe(0);
    expect(revealed.stdout.trim()).toBe("tw_secret");

    const activity = await runCli(["keys", "activity", "key_1", "--json"]);
    expect(activity.exitCode).toBe(0);
    expect(JSON.parse(activity.stdout).items[0].action).toBe("GET /v1/tools");

    const removed = await runCli(["keys", "rm", "key_1", "--yes"]);
    expect(removed.exitCode).toBe(0);
    expect(calls.some((call) => call.method === "DELETE" && call.path === "/v1/api-keys/key_1")).toBe(true);
  });

  test("reports API errors and usage mistakes", async () => {
    const missing = await runCli(["keys", "reveal", "missing", "--json"]);
    expect(missing.exitCode).toBe(1);
    expect(JSON.parse(missing.stdout)).toEqual({ error: { code: "NOT_FOUND", message: "Key not found." } });

    const usage = await runCli(["keys", "reveal"]);
    expect(usage.exitCode).toBe(2);
  });
});
