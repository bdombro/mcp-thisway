import { parseEnv } from "@mcp-thisway/shared";
import { serverEnvSchema } from "./env.schema";

export const env = parseEnv(serverEnvSchema);
