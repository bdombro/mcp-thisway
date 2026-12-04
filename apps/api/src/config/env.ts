import { parseEnv } from "@toolway/shared";
import { serverEnvSchema } from "./env.schema";

export const env = parseEnv(serverEnvSchema);
