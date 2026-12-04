import { Database } from "bun:sqlite";
import { expect, test } from "bun:test";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DATABASE_FILE } from "./constants";
import { openDatabase } from "./open-database";

test("requiring an existing database only opens toolway.db", () => {
  const root = mkdtempSync(join(tmpdir(), "toolway-db-"));
  try {
    const missing = join(root, "missing");
    expect(() => openDatabase(missing, true)).toThrow("TOOLWAY_REQUIRE_EXISTING_DB");
    expect(existsSync(missing)).toBe(false);

    const legacy = join(root, "legacy.db");
    const old = new Database(legacy);
    old.run("PRAGMA user_version = 21");
    old.close();

    expect(() => openDatabase(root, true)).toThrow("TOOLWAY_REQUIRE_EXISTING_DB");
    const existing = new Database(join(root, "toolway.db"));
    existing.run("PRAGMA user_version = 21");
    existing.close();
    const db = openDatabase(root, true);
    try {
      expect(db.query("PRAGMA user_version").get()).toEqual({ user_version: 21 });
      expect(DATABASE_FILE).toBe("toolway.db");
      expect(existsSync(legacy)).toBe(true);
      expect(existsSync(join(root, DATABASE_FILE))).toBe(true);
    } finally {
      db.close();
    }
  } finally {
    rmSync(root, { recursive: true });
  }
});
