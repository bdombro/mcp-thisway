import { env } from "@/config/env";
import { LEGACY_SCHEMA_MESSAGE } from "./constants";
import { openDatabase } from "./open-database";
import { MIGRATIONS } from "./schema";

export const db = openDatabase(env.MCP_THISWAY_DATA, env.MCP_THISWAY_REQUIRE_EXISTING_DB);

db.run("PRAGMA journal_mode = WAL");

const legacy = db
  .query<{ total: number }, []>(
    `SELECT COUNT(*) AS total FROM sqlite_master m
     WHERE m.name = 'sources' AND NOT EXISTS (SELECT 1 FROM pragma_table_info('sources') WHERE name = 'organization_id')`,
  )
  .get();
if (legacy?.total) throw new Error(LEGACY_SCHEMA_MESSAGE.replace("{dir}", env.MCP_THISWAY_DATA));

const applied = db.query<{ user_version: number }, []>("PRAGMA user_version").get()?.user_version ?? 0;
MIGRATIONS.slice(applied).forEach((sql, index) => {
  db.transaction(() => {
    db.run(sql);
    db.run(`PRAGMA user_version = ${applied + index + 1}`);
  })();
});
