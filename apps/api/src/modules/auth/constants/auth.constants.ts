/** Prefix for newly issued keys; verification uses the full credential. */
export const API_KEY_PREFIX = "tw_";

export const AUTH_BASE_PATH = "/v1/auth";

/** Vite dev server origin, trusted only when NODE_ENV is development. */
export const DEV_WEB_ORIGIN = "http://localhost:5173";

export const SIGNUP_CLOSED_MESSAGE = "Sign-ups are closed. Ask whoever runs this Toolway instance for access.";

export const PERSONAL_ORGANIZATION_NAME = "Pessoal";

export const PERSONAL_SLUG_FALLBACK = "pessoal";

export const API_KEY_ACTIONS = ["create", "read", "update", "delete"] as const;

export const SETUP_TOKEN_REQUIRED_MESSAGE =
  "To create the first account, use the setup link shown in the server log or at the end of installation.";
export const RATE_LIMIT_WINDOW_MS = 60_000;

export const MCP_PATH = "/v1/mcp";

export const PROFILE_INVALID_MESSAGE = "Invalid name or photo. The photo must be an image of at most 400 KB.";

export const ORGANIZATION_DATA_TABLES = [
  "sources",
  "tool_calls",
  "memories",
  "memory_versions",
  "memory_links",
  "memories_fts",
  "skills",
  "skill_files",
  "skills_fts",
  "api_key_secrets",
  "audit_events",
  "cli_auth_requests",
] as const;
