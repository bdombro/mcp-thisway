import { queryOptions } from "@tanstack/react-query";
import type { OnboardingView } from "@toolway/shared";
import { api } from "@/lib/api-client";

export const onboardingQuery = queryOptions({
  queryKey: ["onboarding"],
  queryFn: () => api.get<OnboardingView>("/onboarding"),
});
