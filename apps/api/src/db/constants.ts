export const LEGACY_SCHEMA_MESSAGE =
  "The database in {dir} uses the old schema without organizations. Delete that folder and run `bun run seed` to recreate the sample data.";

export const DATABASE_FILE = "toolway.db";

export const MISSING_EXISTING_DB_MESSAGE = "TOOLWAY_REQUIRE_EXISTING_DB is enabled, but no database exists at {path}.";
