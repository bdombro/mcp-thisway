import type { Result } from "@toolway/shared";
import type { JsonSchema, ToolArgs } from "@/modules/connectors/types/connector.types";

export interface SearchToolsInput {
  /** Search terms matched against tool names and descriptions; omitted lists all tools. */
  query?: string;
  /** Restrict matches to one source. */
  source?: string;
  /** Maximum matches to return; defaults to all when no query, otherwise the search default. */
  limit?: number;
  /** Return full detail for every match regardless of count. */
  schemas?: boolean;
}

export interface ToolSummary {
  name: string;
  description: string;
  inputSchema?: JsonSchema;
}

export interface ExecuteOutput {
  result: unknown;
  logs: string[];
}

export type ToolNamespace = Record<string, Record<string, (args?: ToolArgs) => Promise<Result<unknown>>>>;

export interface GatewayCaller {
  organizationId: string;
  apiKeyId: string | null;
}
