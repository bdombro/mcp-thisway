import { Database } from "bun:sqlite";
import { afterEach, expect, test } from "bun:test";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { env } from "@/config/env";
import { DATABASE_FILE, LEGACY_DATABASE_FILE } from "@/db/constants";

const originalData = env.MCP_THISWAY_DATA;
const originalRequireExistingDb = env.MCP_THISWAY_REQUIRE_EXISTING_DB;

afterEach(() => {
  env.MCP_THISWAY_DATA = originalData;
  env.MCP_THISWAY_REQUIRE_EXISTING_DB = originalRequireExistingDb;
});

const loadConnection = (tag: string): Promise<typeof import("../connection")> => import(`../connection.ts?case=${tag}`);

const freshDir = () => mkdtempSync(join(tmpdir(), "mcp-thisway-connection-"));

test("refuses a database that still uses the schema without organizations", async () => {
  const dir = freshDir();
  const old = new Database(join(dir, DATABASE_FILE), { create: true });
  old.run("CREATE TABLE sources (id TEXT PRIMARY KEY)");
  old.close();
  env.MCP_THISWAY_DATA = dir;
  expect(loadConnection("legacy-schema")).rejects.toThrow(dir);
});

test("renames the legacy database file and its wal sidecar", async () => {
  const dir = freshDir();
  const legacy = new Database(join(dir, LEGACY_DATABASE_FILE), { create: true });
  legacy.run("CREATE TABLE marker (id INTEGER)");
  legacy.close();
  writeFileSync(join(dir, `${LEGACY_DATABASE_FILE}-wal`), "");
  env.MCP_THISWAY_DATA = dir;
  const module = await loadConnection("legacy-file");
  expect(existsSync(join(dir, DATABASE_FILE))).toBe(true);
  expect(existsSync(join(dir, LEGACY_DATABASE_FILE))).toBe(false);
  const marker = module.db.query<{ name: string }, []>("SELECT name FROM sqlite_master WHERE name = 'marker'").get();
  expect(marker?.name).toBe("marker");
  module.db.close();
});

test("fails before creating anything when an existing database is required and missing", async () => {
  const dir = join(tmpdir(), `mcp-thisway-missing-${crypto.randomUUID()}`);
  env.MCP_THISWAY_DATA = dir;
  env.MCP_THISWAY_REQUIRE_EXISTING_DB = true;
  await expect(loadConnection("require-existing-missing")).rejects.toThrow("MCP_THISWAY_REQUIRE_EXISTING_DB");
  expect(existsSync(dir)).toBe(false);
});

test("opens an existing database when an existing database is required", async () => {
  const dir = freshDir();
  const existing = new Database(join(dir, DATABASE_FILE), { create: true });
  existing.close();
  env.MCP_THISWAY_DATA = dir;
  env.MCP_THISWAY_REQUIRE_EXISTING_DB = true;
  const module = await loadConnection("require-existing-present");
  expect(existsSync(join(dir, DATABASE_FILE))).toBe(true);
  module.db.close();
});
