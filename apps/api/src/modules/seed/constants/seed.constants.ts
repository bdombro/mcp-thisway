import type { CreateSourceInput } from "@toolway/shared";

export const SEED_USER = {
  /** Sign-in address for the local demo account. */
  email: "me@toolway.local",
  /** Password for the local demo account. */
  password: "senha-forte-123",
  /** Display name for the local demo account. */
  name: "Toolway Demo",
};

export const SEED_API_KEY_NAME = "seed";

export const SEED_SOURCES: CreateSourceInput[] = [
  { name: "deepwiki", config: { kind: "mcp", url: "https://mcp.deepwiki.com/mcp", headers: {} } },
  {
    name: "everything",
    config: { kind: "stdio", command: "npx", args: ["-y", "@modelcontextprotocol/server-everything"], env: {} },
  },
  {
    name: "petstore",
    config: {
      kind: "openapi",
      spec: "https://petstore3.swagger.io/api/v3/openapi.json",
      baseUrl: null,
      headers: {},
      query: {},
    },
  },
  { name: "linear", config: { kind: "mcp", url: "https://mcp.linear.app/mcp", headers: {} } },
];
