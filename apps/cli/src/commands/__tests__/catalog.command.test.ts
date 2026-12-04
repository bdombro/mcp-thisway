import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const home = mkdtempSync(join(tmpdir(), "toolway-catalog-"));
const cliEntry = join(import.meta.dir, "..", "..", "index.ts");

const catalog = {
  sections: [
    {
      id: "popular",
      title: "Popular",
      items: [
        {
          id: "linear",
          name: "Linear",
          description: "Issues",
          url: "https://mcp.linear.app/mcp",
          icon: null,
          auth: "oauth",
          tokenUrl: null,
          featured: true,
          installed: false,
          sourceName: null,
          status: null,
        },
      ],
    },
  ],
};
const source = { name: "linear", status: "connected", toolCount: 3, auth: "oauth", error: null };

let server: Bun.Server<undefined>;
const requests: { method: string; path: string; query: string | null; body: unknown }[] = [];

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: async (request) => {
      const url = new URL(request.url);
      const body = request.method === "POST" ? await request.json() : null;
      requests.push({ method: request.method, path: url.pathname, query: url.searchParams.get("query"), body });
      if (request.method === "GET" && url.pathname === "/v1/catalog") {
        return Response.json({ data: catalog, error: null });
      }
      if (request.method === "POST" && url.pathname === "/v1/catalog/install") {
        if ((body as { id: string }).id === "missing") {
          return Response.json(
            { data: null, error: { code: "CATALOG_ITEM_NOT_FOUND", status: 404, message: "Connector isn't in the catalog." } },
            { status: 404 },
          );
        }
        return Response.json({ data: source, error: null }, { status: 201 });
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

describe("catalog command", () => {
  test("search hits GET /catalog with the query and prints a table or raw JSON", async () => {
    const json = await runCli(["catalog", "search", "lin", "--json"]);
    expect(json.exitCode).toBe(0);
    expect(JSON.parse(json.stdout)).toEqual(catalog);
    expect(requests.at(-1)).toMatchObject({ method: "GET", path: "/v1/catalog", query: "lin" });

    const human = await runCli(["catalog", "search"]);
    expect(human.exitCode).toBe(0);
    expect(human.stdout).toContain("linear");
    expect(human.stdout).toContain("Linear");
    expect(requests.at(-1)).toMatchObject({ method: "GET", path: "/v1/catalog", query: null });
  });

  test("install posts the id to /catalog/install and prints the source", async () => {
    const result = await runCli(["catalog", "install", "linear", "--json"]);
    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual(source);
    expect(requests.at(-1)).toMatchObject({ method: "POST", path: "/v1/catalog/install", body: { id: "linear" } });
  });

  test("API errors exit 1 with the error envelope; usage mistakes exit 2", async () => {
    const missing = await runCli(["catalog", "install", "missing", "--json"]);
    expect(missing.exitCode).toBe(1);
    expect(JSON.parse(missing.stdout)).toEqual({
      error: { code: "CATALOG_ITEM_NOT_FOUND", message: "Connector isn't in the catalog." },
    });

    const usage = await runCli(["catalog", "install"]);
    expect(usage.exitCode).toBe(2);
  });
});
