import { Database } from "bun:sqlite";
import { existsSync, mkdirSync, renameSync } from "node:fs";
import { DATABASE_FILE, LEGACY_DATABASE_FILE, MISSING_EXISTING_DB_MESSAGE } from "./constants";

/** Open the existing database, promoting the legacy filename if necessary. */
export const openDatabase = (dataDir: string, requireExisting: boolean) => {
  const databasePath = `${dataDir}/${DATABASE_FILE}`;
  const legacyPath = `${dataDir}/${LEGACY_DATABASE_FILE}`;

  if (requireExisting && !existsSync(databasePath) && !existsSync(legacyPath)) {
    throw new Error(MISSING_EXISTING_DB_MESSAGE.replace("{path}", databasePath));
  }

  mkdirSync(dataDir, { recursive: true });

  if (!existsSync(databasePath) && existsSync(legacyPath)) {
    for (const suffix of ["", "-wal", "-shm"]) {
      if (existsSync(legacyPath + suffix)) renameSync(legacyPath + suffix, databasePath + suffix);
    }
  }

  return new Database(databasePath, { create: !requireExisting, strict: true });
};
