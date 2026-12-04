import { hostname } from "node:os";
import type { AgentApiKeyView, Result } from "@toolway/shared";
import { AGENT_KEY_NAME_MAX } from "@/constants/cli.constants";
import { checkAgentKey, issueAgentKey } from "@/services/toolway-api.service";
import type { Connection } from "@/types/config.types";

export interface AgentKey {
  /** Key used to authenticate the agent. */
  apiKey: string;
  /** Issued key name, or null when the computer key is used. */
  keyName: string | null;
}

export interface AgentKeyDeps {
  /** Issues a key for the agent. */
  issue: (name: string) => Promise<Result<AgentApiKeyView>>;
  /** Checks whether an existing key is valid for the agent. */
  works: (keyName: string, apiKey: string) => Promise<boolean>;
  /** Host label override for key naming. */
  host?: string;
}

export const hostLabel = (name = hostname()) => name.replace(/\.local$/, "") || "computer";

export const agentKeyName = (agent: string, host = hostLabel()) =>
  `${agent} · ${host}`.slice(0, AGENT_KEY_NAME_MAX).trim();

export const bearerKey = (authorization: unknown) =>
  typeof authorization === "string" ? (authorization.match(/^Bearer\s+(\S+)$/)?.[1] ?? null) : null;

export const resolveAgentKey = async (
  connection: Connection,
  agent: string,
  currentKey: string | null,
  { issue, works, host }: AgentKeyDeps,
): Promise<AgentKey> => {
  const keyName = agentKeyName(agent, host);
  if (currentKey && currentKey !== connection.apiKey && (await works(keyName, currentKey)))
    return { apiKey: currentKey, keyName };
  const issued = await issue(keyName);
  if (issued.error) return { apiKey: connection.apiKey, keyName: null };
  return { apiKey: issued.data.key, keyName: issued.data.name ?? keyName };
};

export const remoteAgentKeyDeps = (connection: Connection): AgentKeyDeps => ({
  issue: (name) => issueAgentKey(connection, name),
  works: (keyName, apiKey) => checkAgentKey(connection, keyName, apiKey),
});
