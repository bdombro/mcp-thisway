import { z } from "zod";

const flag = z
  .enum(["true", "false", "1", "0"])
  .default("false")
  .transform((value) => value === "true" || value === "1");

const flagOn = z
  .enum(["true", "false", "1", "0"])
  .default("true")
  .transform((value) => value === "true" || value === "1");

export const serverEnvSchema = z.object({
  PUBLIC_URL: z
    .url()
    .default("http://localhost:4312")
    .transform((url) => url.replace(/\/$/, "")),
  MCP_THISWAY_SECRET: z.string().min(32, "MCP_THISWAY_SECRET must be at least 32 characters"),
  MCP_THISWAY_DATA: z.string().default("./data"),
  MCP_THISWAY_REQUIRE_EXISTING_DB: flag,
  ALLOW_SIGNUP: flag,
  MCP_THISWAY_ENABLE_EXECUTE: flagOn,
  MCP_THISWAY_ENABLE_STDIO: flag,
  MCP_THISWAY_ALLOW_PRIVATE_URLS: flag,
  MCP_THISWAY_SETUP_TOKEN: z.string().min(16).optional(),
  MCP_THISWAY_RATE_LIMIT_PER_MINUTE: z.coerce.number().int().min(1).default(240),
  MCP_THISWAY_OAUTH_BROKER_URL: z
    .url()
    .default("https://auth.runelay.com")
    .transform((url) => url.replace(/\/$/, "")),
  MCP_THISWAY_GOOGLE_CLIENT_ID: z.string().optional(),
  MCP_THISWAY_GITHUB_CLIENT_ID: z.string().optional(),
  GITHUB_CLIENT_ID: z.string().optional(),
  GITHUB_CLIENT_SECRET: z.string().optional(),
  WEB_DIST: z.string().default("../web/dist"),
  HOST: z.string().default("127.0.0.1"),
  PORT: z.coerce.number().int().default(4312),
});
