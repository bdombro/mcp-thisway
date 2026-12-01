import { homedir } from "node:os";
import { parseEnv } from "@mcp-thisway/shared";
import { z } from "zod";

const optionalText = z.preprocess((value) => (value === "" ? undefined : value), z.string().min(1).optional());

const cliEnvSchema = z.object({
  MCP_THISWAY_URL: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z
      .url()
      .transform((url) => url.replace(/\/$/, ""))
      .optional(),
  ),
  MCP_THISWAY_API_KEY: optionalText,
  MCP_THISWAY_HOME: optionalText.transform((value) => value ?? homedir()),
  MCP_THISWAY_MEMORY_DIR: optionalText,
  MCP_THISWAY_SKILLS_DIR: optionalText,
  XDG_CONFIG_HOME: optionalText,
  KIMI_CODE_HOME: optionalText,
  MCP_THISWAY_SKIP_KEYCHAIN: z
    .enum(["", "0", "1", "true", "false"])
    .optional()
    .transform((value) => value === "1" || value === "true"),
});

export const cliEnv = parseEnv(cliEnvSchema);
