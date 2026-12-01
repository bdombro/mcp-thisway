import type { VersionView } from "@mcp-thisway/shared";
import { queryOptions } from "@tanstack/react-query";
import { api } from "@/lib/api-client";

export const versionQuery = queryOptions({
  queryKey: ["system", "version"],
  queryFn: () => api.get<VersionView>("/system/version"),
  staleTime: 10 * 60 * 1000,
});
