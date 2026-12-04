type ErrorDefinition = {
  /** HTTP status associated with the error. */
  status: number;
  /** Default text shown when no specific message is supplied. */
  message: string;
};

export const ERROR_CATALOG = {
  UNAUTHORIZED: { status: 401, message: "Sign in or send a valid API key." },
  SESSION_REQUIRED: { status: 401, message: "This action requires signing in to the panel." },
  RATE_LIMITED: { status: 429, message: "Too many requests with this key. Wait a minute and try again." },
  INVALID_INPUT: { status: 400, message: "Invalid data." },
  NOT_FOUND: { status: 404, message: "Route not found. The API lives at /v1." },
  API_KEY_NOT_FOUND: { status: 404, message: "API key not found." },
  SOURCE_NOT_FOUND: { status: 404, message: "Connection not found." },
  ORGANIZATION_REQUIRED: { status: 403, message: "Pick an organization to continue." },
  FORBIDDEN: { status: 403, message: "You don't have access to this organization." },
  LAST_ORGANIZATION: { status: 409, message: "This is your only organization." },
  MEMBERS_WITHOUT_ORGANIZATION: {
    status: 409,
    message: "Some members have no other organization. Remove them before deleting it.",
  },
  MEMORY_NOT_FOUND: { status: 404, message: "Memory not found." },
  SKILL_NOT_FOUND: { status: 404, message: "Skill not found." },
  SKILL_FILE_NOT_FOUND: { status: 404, message: "Skill file not found." },
  CATALOG_ITEM_NOT_FOUND: { status: 404, message: "Connector isn't in the catalog." },
  ALREADY_EXISTS: { status: 409, message: "An item with this identifier already exists." },
  TOOL_NOT_FOUND: { status: 404, message: "Tool not found. Use search_tools." },
  NEEDS_AUTH: { status: 409, message: "The connection needs you to sign in." },
  OAUTH_UNSUPPORTED: { status: 400, message: "OAuth sign-in only works for remote MCP." },
  OAUTH_FAILED: { status: 502, message: "OAuth sign-in failed." },
  CONNECTION_FAILED: { status: 502, message: "Couldn't connect." },
  TOOL_FAILED: { status: 502, message: "The tool returned an error." },
  EXECUTE_FAILED: { status: 422, message: "The code failed." },
  STORAGE_FAILED: { status: 500, message: "Failed to read or write the database." },
  INTERNAL: { status: 500, message: "Unexpected server error." },
  CLI_AUTH_NOT_FOUND: {
    status: 404,
    message: "This code expired or was already used. Run toolway login again in the terminal.",
  },
  CLI_AUTH_RATE_LIMITED: { status: 429, message: "Too many sign-in requests from this address. Wait a minute." },
  API_KEY_REQUIRED: { status: 401, message: "This action only works with an API key." },
  UPSTREAM_FAILED: { status: 502, message: "The Toolway server responded with an error." },
  // CLI-only; the API never emits it.
  USAGE: { status: 400, message: "Check usage with toolway help." },
} as const satisfies Record<string, ErrorDefinition>;
