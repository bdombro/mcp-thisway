import {
  type AgentApiKeyView,
  type AgentKeyCheckView,
  attempt,
  type CliAuthPollView,
  type CliAuthStartView,
  type CliStatusView,
  type ContextBriefView,
  type ContextClient,
  fail,
  type GithubSkillCandidate,
  type ImportedMemoryInput,
  type ImportedSkillInput,
  type ImportResultView,
  type ImportSourceInput,
  type ImportView,
  ok,
  type Page,
  type Result,
  type SkillExportView,
  type SkillListItemView,
  type SkillView,
  type SourceStatus,
  type SourceView,
} from "@toolway/shared";
import { HEALTH_TIMEOUT_MS, SKILL_PAGE_SIZE } from "@/constants/cli.constants";
import type { Connection } from "@/types/config.types";

/** HTTP methods the Toolway API client sends. */
type ApiMethod = "GET" | "POST" | "PATCH" | "DELETE";

/** Options for a request to the Toolway API. */
type RequestOptions = {
  /** Full agent API key sent as a bearer token when provided. */
  apiKey?: string;
  /** JSON-serializable request payload. */
  body?: unknown;
};

/** Calls the Toolway HTTP API and returns its typed result. */
const requestApi = async <T>(
  url: string,
  method: ApiMethod,
  path: string,
  options: RequestOptions = {},
): Promise<Result<T>> => {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (options.apiKey) headers.authorization = `Bearer ${options.apiKey}`;
  const response = await attempt(
    () =>
      fetch(`${url}/v1${path}`, {
        method,
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
      }),
    "UPSTREAM_FAILED",
  );
  if (response.error) return fail("UPSTREAM_FAILED", `Couldn't reach ${url}: ${response.error.message}`);
  const parsed = await attempt(() => response.data.json() as Promise<Result<T>>, "UPSTREAM_FAILED");
  if (parsed.error) return fail("UPSTREAM_FAILED", `${url} returned HTTP ${response.data.status}`);
  return parsed.data;
};

/** Calls the Toolway HTTP API with the connection's URL and API key. */
export const callApi = <T>(connection: Connection, method: ApiMethod, path: string, body?: unknown) =>
  requestApi<T>(connection.url, method, path, { apiKey: connection.apiKey, body });

export const checkHealth = async (url: string) => {
  const response = await attempt(
    () => fetch(`${url}/health`, { signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS) }),
    "UPSTREAM_FAILED",
  );
  if (response.error || !response.data.ok) return false;
  const body = await attempt(() => response.data.text(), "UPSTREAM_FAILED");
  return body.data?.trim() === "ok";
};

export const startCliAuth = (url: string, device: string) =>
  requestApi<CliAuthStartView>(url, "POST", "/cli/auth", { body: { device } });

export const pollCliAuth = (url: string, pollToken: string) =>
  requestApi<CliAuthPollView>(url, "GET", `/cli/auth/${encodeURIComponent(pollToken)}`);

export const fetchStatus = (connection: Connection) => callApi<CliStatusView>(connection, "GET", "/cli/status");

export const checkAgentKey = async (connection: Connection, name: string, key: string) =>
  (await callApi<AgentKeyCheckView>(connection, "POST", "/api-keys/agent/check", { name, key })).data?.valid === true;

export const issueAgentKey = (connection: Connection, name: string) =>
  callApi<AgentApiKeyView>(connection, "POST", "/api-keys/agent", { name });

export const revokeCurrentKey = (connection: Connection) => callApi<null>(connection, "DELETE", "/cli/key");

export const pushSources = (connection: Connection, sources: ImportSourceInput[]) =>
  callApi<ImportView>(connection, "POST", "/sources/import", { sources });

export const pushMemories = (connection: Connection, memories: ImportedMemoryInput[]) =>
  callApi<Partial<ImportResultView>>(connection, "POST", "/memories/import", { memories });

export const pushSkills = (connection: Connection, skills: ImportedSkillInput[]) =>
  callApi<Partial<ImportResultView>>(connection, "POST", "/skills/import", { skills });

export const fetchBrief = (connection: Connection, client: ContextClient) =>
  callApi<ContextBriefView>(connection, "GET", `/context/brief?client=${client}`);

export const listEnabledSkills = async (connection: Connection): Promise<Result<SkillListItemView[]>> => {
  const skills: SkillListItemView[] = [];
  let cursor: number | null = 0;
  while (cursor !== null) {
    const page: Result<Page<SkillListItemView>> = await callApi<Page<SkillListItemView>>(
      connection,
      "GET",
      `/skills?enabled=true&cursor=${cursor}&limit=${SKILL_PAGE_SIZE}`,
    );
    if (page.error) return page;
    skills.push(...page.data.items);
    cursor = page.data.nextCursor;
  }
  return ok(skills);
};

export const exportSkills = (connection: Connection, slugs: string[]) =>
  callApi<SkillExportView[]>(connection, "POST", "/skills/export", { slugs });

export const listSourcesByStatus = (connection: Connection, status: SourceStatus) =>
  callApi<SourceView[]>(connection, "GET", `/sources?status=${status}`);

export const discoverGithubSkills = (connection: Connection, source: string) =>
  callApi<GithubSkillCandidate[]>(connection, "POST", "/skills/github/discover", { source });

export const installGithubSkill = (connection: Connection, source: string, skill?: string) =>
  callApi<SkillView>(connection, "POST", "/skills/github/install", { source, skill });

export const uploadSkill = (connection: Connection, filename: string, content: string) =>
  callApi<SkillView>(connection, "POST", "/skills/upload", { filename, content });

export const callSourceTool = (connection: Connection, source: string, tool: string, args: Record<string, unknown>) =>
  callApi<unknown>(connection, "POST", `/sources/${encodeURIComponent(source)}/tools/${encodeURIComponent(tool)}/call`, {
    args,
  });
