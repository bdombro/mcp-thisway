import { app } from "@/app";
import { env } from "@/config/env";
import { migrateAuth } from "@/modules/auth/lib/migrate-auth";
import { setupUrl } from "@/modules/auth/lib/setup-token";
import { countUsers } from "@/modules/auth/repositories/user.repository";
import { CLAUDE_COMPAT_PORT } from "@/modules/oauth/constants/oauth.constants";
import { rehashSourceUrls } from "@/modules/sources/repositories/source.repository";

await migrateAuth();
rehashSourceUrls();

Bun.serve({ hostname: env.HOST, port: env.PORT, idleTimeout: 0, fetch: app.fetch });
if (env.PORT !== CLAUDE_COMPAT_PORT) {
  Bun.serve({ hostname: env.HOST, port: CLAUDE_COMPAT_PORT, idleTimeout: 0, fetch: app.fetch });
}

console.log(`mcp-thisway at ${env.PUBLIC_URL} · API at /v1 · MCP at /v1/mcp`);

if (countUsers() === 0) {
  console.log(`\nFirst sign-in: use this setup link to create the owner account:\n${setupUrl()}\n`);
}
