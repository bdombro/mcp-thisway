import { homedir } from "node:os";
import { parseEnv, resolveDataDir } from "@toolway/shared";
import { z } from "zod";

const optionalText = z.preprocess((value) => (value === "" ? undefined : value), z.string().min(1).optional());

const cliEnvSchema = z.object({
  TOOLWAY_URL: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z
      .url()
      .default("http://localhost:4312")
      .transform((url) => url.replace(/\/$/, "")),
  ),
  TOOLWAY_API_KEY: optionalText,
  TOOLWAY_HOME: optionalText.transform((value) => value ?? homedir()),
  TOOLWAY_DATA: optionalText,
  TOOLWAY_MEMORY_DIR: optionalText,
  TOOLWAY_SKILLS_DIR: optionalText,
  XDG_CONFIG_HOME: optionalText,
  KIMI_CODE_HOME: optionalText,
  TOOLWAY_SKIP_KEYCHAIN: z
    .enum(["", "0", "1", "true", "false"])
    .optional()
    .transform((value) => value === "1" || value === "true"),
});

export const cliEnv = parseEnv(
  cliEnvSchema.transform((env) => ({
    ...env,
    TOOLWAY_DATA: resolveDataDir(env.TOOLWAY_DATA, env.TOOLWAY_HOME),
  })),
);
