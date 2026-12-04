import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const home = mkdtempSync(join(tmpdir(), "toolway-call-"));
const cliEntry = join(import.meta.dir, "..", "..", "index.ts");

let server: Bun.Server<undefined>;
const calls: { path: string; auth: string | null; body: unknown }[] = [];

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: async (request) => {
      const url = new URL(request.url);
      if (request.method === "POST" && url.pathname.endsWith("/call")) {
        const body = await request.json();
        calls.push({ path: url.pathname, auth: request.headers.get("authorization"), body });
        const [, , , source, , tool] = url.pathname.split("/");
        if (tool === "fail") {
          return Response.json(
            { data: null, error: { code: "TOOL_FAILED", status: 502, message: "boom" } },
            { status: 502 },
          );
        }
        return Response.json({ data: { source, tool, args: (body as { args: unknown }).args }, error: null });
      }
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

describe("call command", () => {
  test("calls a tool with inline JSON and empty default args", async () => {
    const inline = await runCli(["call", "gdocsmith.export", '{"doc":"abc"}']);
    expect(inline.exitCode).toBe(0);
    expect(JSON.parse(inline.stdout)).toEqual({
      source: "gdocsmith",
      tool: "export",
      args: { doc: "abc" },
    });

    const empty = await runCli(["call", "gdocsmith.status"]);
    expect(empty.exitCode).toBe(0);
    expect(JSON.parse(empty.stdout)).toEqual({
      source: "gdocsmith",
      tool: "status",
      args: {},
    });
    expect(calls[0]?.auth).toBe("Bearer tw_test_key");
  });

  test("reads JSON or YAML from stdin and formats YAML output with --yaml", async () => {
    const fromStdin = await runCli(["call", "gdocsmith.export"], '{"doc":"from-stdin"}\n');
    expect(fromStdin.exitCode).toBe(0);
    expect(JSON.parse(fromStdin.stdout)).toEqual({
      source: "gdocsmith",
      tool: "export",
      args: { doc: "from-stdin" },
    });

    const fromYaml = await runCli(
      ["call", "gdocsmith.export", "--yaml"],
      "doc: from-yaml\ncommentsIncludeResolved: true\n",
    );
    expect(fromYaml.exitCode).toBe(0);
    expect(Bun.YAML.parse(fromYaml.stdout)).toEqual({
      source: "gdocsmith",
      tool: "export",
      args: { doc: "from-yaml", commentsIncludeResolved: true },
    });
  });

  test("prints raw result with --json and exits non-zero on usage, input, or tool errors", async () => {
    const raw = await runCli(["call", "gdocsmith.status", "--json"]);
    expect(raw.exitCode).toBe(0);
    expect(JSON.parse(raw.stdout)).toEqual({
      source: "gdocsmith",
      tool: "status",
      args: {},
    });

    const badTarget = await runCli(["call", "gdocsmith"]);
    expect(badTarget.exitCode).toBe(2);

    const badInput = await runCli(["call", "gdocsmith.status", "{not-json"]);
    expect(badInput.exitCode).toBe(1);

    const failed = await runCli(["call", "gdocsmith.fail", "--json"]);
    expect(failed.exitCode).toBe(1);
    expect(JSON.parse(failed.stdout)).toEqual({
      error: { code: "TOOL_FAILED", message: "boom" },
    });
  });
});
