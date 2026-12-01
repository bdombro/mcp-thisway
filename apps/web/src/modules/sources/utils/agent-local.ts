import type { SourceView } from "@mcp-thisway/shared";

export const isAgentLocal = ({ config, status }: Pick<SourceView, "config" | "status">) =>
  config.kind === "stdio" && status === "error";
