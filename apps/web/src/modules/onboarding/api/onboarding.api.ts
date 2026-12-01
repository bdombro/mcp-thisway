import type { OnboardingView } from "@mcp-thisway/shared";
import { queryOptions } from "@tanstack/react-query";
import { api } from "@/lib/api-client";

export const onboardingQuery = queryOptions({
  queryKey: ["onboarding"],
  queryFn: () => api.get<OnboardingView>("/onboarding"),
});
