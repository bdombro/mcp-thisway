import { Database } from "bun:sqlite";
import { expect, test } from "bun:test";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DATABASE_FILE, LEGACY_DATABASE_FILE } from "./constants";
import { openDatabase } from "./open-database";

test("requiring an existing database neither creates the path nor rejects a legacy database", () => {
  const root = mkdtempSync(join(tmpdir(), "mcp-thisway-db-"));
  try {
    const missing = join(root, "missing");
    expect(() => openDatabase(missing, true)).toThrow("MCP_THISWAY_REQUIRE_EXISTING_DB");
    expect(existsSync(missing)).toBe(false);

    const legacy = join(root, LEGACY_DATABASE_FILE);
    const old = new Database(legacy);
    old.run("PRAGMA user_version = 21");
    old.close();

    const db = openDatabase(root, true);
    try {
      expect(db.query("PRAGMA user_version").get()).toEqual({ user_version: 21 });
      expect(existsSync(legacy)).toBe(false);
      expect(existsSync(join(root, DATABASE_FILE))).toBe(true);
    } finally {
      db.close();
    }
  } finally {
    rmSync(root, { recursive: true });
  }
});
