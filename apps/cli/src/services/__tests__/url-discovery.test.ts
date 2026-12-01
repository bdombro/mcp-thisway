import { afterEach, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const home = mkdtempSync(join(tmpdir(), "mcp-thisway-discovery-"));
process.env.MCP_THISWAY_HOME = home;

const { discoverUrl } = await import("../../commands/login.command");
const { SERVER_ENV_FILE: serverEnvFile } = await import("../../constants/cli.constants");
const original = globalThis.fetch;

const serve = (healthy: string[]) => {
  const probed: string[] = [];
  globalThis.fetch = (async (input: string | URL | Request) => {
    const { origin } = new URL(String(input));
    probed.push(origin);
    return new Response(healthy.includes(origin) ? "ok" : "nope", { status: healthy.includes(origin) ? 200 : 503 });
  }) as typeof fetch;
  return probed;
};

const writeServerEnv = (content: string) => {
  mkdirSync(dirname(serverEnvFile), { recursive: true });
  writeFileSync(serverEnvFile, content);
};

afterEach(() => {
  globalThis.fetch = original;
  rmSync(serverEnvFile, { force: true });
});

test("the server env PUBLIC_URL wins over the default port", async () => {
  writeServerEnv("PUBLIC_URL=http://127.0.0.1:4317\n");
  const probed = serve(["http://127.0.0.1:4317", "http://localhost:4312"]);
  expect(await discoverUrl()).toBe("http://127.0.0.1:4317");
  expect(probed).toEqual(["http://127.0.0.1:4317"]);
});

test("a stale server env PUBLIC_URL falls back to localhost:4312", async () => {
  writeServerEnv("PUBLIC_URL=http://127.0.0.1:4320\n");
  const probed = serve(["http://localhost:4312"]);
  expect(await discoverUrl()).toBe("http://localhost:4312");
  expect(probed).toEqual(["http://127.0.0.1:4320", "http://localhost:4312"]);
});

test("a missing or unrelated server env file falls back to localhost:4312", async () => {
  serve(["http://localhost:4312"]);
  expect(await discoverUrl()).toBe("http://localhost:4312");
  writeServerEnv("PORT=4312\n");
  expect(await discoverUrl()).toBe("http://localhost:4312");
  serve([]);
  expect(await discoverUrl()).toBeNull();
});
