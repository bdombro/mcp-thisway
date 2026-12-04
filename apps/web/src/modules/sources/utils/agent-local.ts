import type { SourceView } from "@toolway/shared";

export const isAgentLocal = ({ config, status }: Pick<SourceView, "config" | "status">) =>
  config.kind === "stdio" && status === "error";
