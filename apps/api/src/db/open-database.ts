import { Database } from "bun:sqlite";
import { existsSync, mkdirSync } from "node:fs";
import { DATABASE_FILE, MISSING_EXISTING_DB_MESSAGE } from "./constants";

/** Open the Toolway SQLite database in `dataDir`. */
export const openDatabase = (dataDir: string, requireExisting: boolean) => {
  const databasePath = `${dataDir}/${DATABASE_FILE}`;

  if (requireExisting && !existsSync(databasePath)) {
    throw new Error(MISSING_EXISTING_DB_MESSAGE.replace("{path}", databasePath));
  }

  mkdirSync(dataDir, { recursive: true });

  return new Database(databasePath, { create: !requireExisting, strict: true });
};
