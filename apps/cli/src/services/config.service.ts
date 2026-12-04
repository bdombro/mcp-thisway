import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { attemptSync, fail, ok, type Result } from "@toolway/shared";
import { z } from "zod";
import { cliEnv } from "@/config/env";
import { CONFIG_FILE, DATA_DIR } from "@/constants/cli.constants";
import type { Connection, StoredConfig } from "@/types/config.types";

const storedConfigSchema = z.object({
  apiKey: z.string().min(1),
  organizationName: z.string(),
});

export const readStoredConfig = (): Result<StoredConfig | null> => {
  if (!existsSync(CONFIG_FILE)) return ok(null);
  const raw = attemptSync(() => JSON.parse(readFileSync(CONFIG_FILE, "utf8")) as unknown, "INVALID_INPUT");
  if (raw.error) return fail("INVALID_INPUT", `Couldn't read ${CONFIG_FILE}. Run toolway login again.`);
  const parsed = storedConfigSchema.safeParse(raw.data);
  return parsed.success ? ok(parsed.data) : fail("INVALID_INPUT", `${CONFIG_FILE} is incomplete. Run toolway login.`);
};

export const saveConfig = (config: StoredConfig): Result<null> =>
  attemptSync(() => {
    mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    writeFileSync(CONFIG_FILE, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });
    chmodSync(CONFIG_FILE, 0o600);
    return null;
  }, "STORAGE_FAILED");

export const clearConfig = (): Result<null> =>
  attemptSync(() => {
    rmSync(CONFIG_FILE, { force: true });
    return null;
  }, "STORAGE_FAILED");

export const resolveConnection = (): Result<Connection> => {
  const stored = readStoredConfig();
  if (stored.error) return stored;
  const apiKey = cliEnv.TOOLWAY_API_KEY ?? stored.data?.apiKey;
  if (!apiKey) return fail("UNAUTHORIZED", "You're not logged in. Run toolway login first.");
  return ok({ url: cliEnv.TOOLWAY_URL, apiKey, fromEnv: Boolean(cliEnv.TOOLWAY_API_KEY) });
};
