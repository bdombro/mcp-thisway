import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const home = mkdtempSync(join(tmpdir(), "toolway-activity-"));
const cliEntry = join(import.meta.dir, "..", "..", "index.ts");

let server: Bun.Server<undefined>;
const requests: string[] = [];

const page = {
  items: [
    {
      id: 1,
      source: "github",
      tool: "search_code",
      ok: false,
      durationMs: 42,
      createdAt: "2026-12-01T00:00:00Z",
      keyId: "k1",
      keyName: "laptop",
    },
  ],
  total: 1,
  nextCursor: null,
};

const summary = {
  days: 30,
  calls: 120,
  errors: 6,
  errorRate: 0.05,
  changePercent: 12,
  averageMs: 80,
  daily: [],
  bySource: [],
  topTools: [],
  byKind: [],
  recentSkills: [],
  recentMemories: [],
};

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: (request) => {
      const url = new URL(request.url);
      requests.push(`${url.pathname}${url.search}`);
      if (url.pathname === "/v1/activity/calls") {
        if (url.searchParams.get("source") === "broken") {
          return Response.json(
            { data: null, error: { code: "UPSTREAM_FAILED", status: 502, message: "boom" } },
            { status: 502 },
          );
        }
        return Response.json({ data: page, error: null });
      }
      if (url.pathname === "/v1/activity/summary") return Response.json({ data: summary, error: null });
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

describe("activity command", () => {
  test("lists calls with flags mapped to query params", async () => {
    const result = await runCli(["activity", "--source", "github", "--limit", "5"]);
    expect(result.exitCode).toBe(0);
    expect(requests.at(-1)).toBe("/v1/activity/calls?source=github&limit=5");
    expect(result.stdout).toContain("search_code");
    expect(result.stdout).toContain("error");

    const json = await runCli(["activity", "--json"]);
    expect(json.exitCode).toBe(0);
    expect(requests.at(-1)).toBe("/v1/activity/calls");
    expect(JSON.parse(json.stdout)).toEqual(page);
  });

  test("summary prints totals", async () => {
    const result = await runCli(["activity", "summary"]);
    expect(result.exitCode).toBe(0);
    expect(requests.at(-1)).toBe("/v1/activity/summary");
    expect(result.stdout).toContain("calls: 120");
    expect(result.stdout).toContain("errors: 6");
  });

  test("returns API errors and usage errors", async () => {
    const failed = await runCli(["activity", "--source", "broken", "--json"]);
    expect(failed.exitCode).toBe(1);
    expect(JSON.parse(failed.stdout)).toEqual({ error: { code: "UPSTREAM_FAILED", message: "boom" } });

    const usage = await runCli(["activity", "bogus"]);
    expect(usage.exitCode).toBe(2);
  });
});
