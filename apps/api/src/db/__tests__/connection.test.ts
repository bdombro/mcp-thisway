import { Database } from "bun:sqlite";
import { afterEach, expect, test } from "bun:test";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { env } from "@/config/env";
import { DATABASE_FILE } from "@/db/constants";

const originalData = env.TOOLWAY_DATA;
const originalRequireExistingDb = env.TOOLWAY_REQUIRE_EXISTING_DB;

afterEach(() => {
  env.TOOLWAY_DATA = originalData;
  env.TOOLWAY_REQUIRE_EXISTING_DB = originalRequireExistingDb;
});

const loadConnection = (tag: string): Promise<typeof import("../connection")> => import(`../connection.ts?case=${tag}`);

const freshDir = () => mkdtempSync(join(tmpdir(), "toolway-connection-"));

test("refuses a database that still uses the schema without organizations", async () => {
  const dir = freshDir();
  const old = new Database(join(dir, DATABASE_FILE), { create: true });
  old.run("CREATE TABLE sources (id TEXT PRIMARY KEY)");
  old.close();
  env.TOOLWAY_DATA = dir;
  expect(loadConnection("legacy-schema")).rejects.toThrow(dir);
});

test("creates toolway.db without opening a legacy database", async () => {
  const dir = freshDir();
  const legacy = new Database(join(dir, "legacy.db"), { create: true });
  legacy.run("CREATE TABLE marker (id INTEGER)");
  legacy.close();
  env.TOOLWAY_DATA = dir;
  const module = await loadConnection("legacy-file");
  expect(DATABASE_FILE).toBe("toolway.db");
  expect(existsSync(join(dir, DATABASE_FILE))).toBe(true);
  expect(existsSync(join(dir, "legacy.db"))).toBe(true);
  const marker = module.db.query<{ name: string }, []>("SELECT name FROM sqlite_master WHERE name = 'marker'").get();
  expect(marker).toBeNull();
  module.db.close();
});

test("fails before creating anything when an existing database is required and missing", async () => {
  const dir = join(tmpdir(), `toolway-missing-${crypto.randomUUID()}`);
  env.TOOLWAY_DATA = dir;
  env.TOOLWAY_REQUIRE_EXISTING_DB = true;
  await expect(loadConnection("require-existing-missing")).rejects.toThrow("TOOLWAY_REQUIRE_EXISTING_DB");
  expect(existsSync(dir)).toBe(false);
});

test("opens an existing database when an existing database is required", async () => {
  const dir = freshDir();
  const existing = new Database(join(dir, DATABASE_FILE), { create: true });
  existing.close();
  env.TOOLWAY_DATA = dir;
  env.TOOLWAY_REQUIRE_EXISTING_DB = true;
  const module = await loadConnection("require-existing-present");
  expect(existsSync(join(dir, DATABASE_FILE))).toBe(true);
  module.db.close();
});
