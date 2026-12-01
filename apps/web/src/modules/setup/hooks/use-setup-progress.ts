import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { apiKeysQuery } from "@/modules/api-keys/api/api-keys.api";
import { onboardingQuery } from "@/modules/onboarding/api/onboarding.api";
import { SETUP_STEPS } from "@/modules/setup/constants/setup.constants";
import { addSetupMark, useSetupMarks } from "@/modules/setup/stores/setup-marks.store";
import type { SetupStepId, SetupStepState } from "@/modules/setup/types/setup.types";
import { usedAgents } from "@/modules/setup/utils/agent-presence";
import { needsAuthQuery } from "@/modules/sources/api/sources.api";

export const useSetupProgress = (organizationId: string) => {
  const { data: onboarding } = useQuery(onboardingQuery);
  const { data: apiKeys, isPending: keysPending } = useQuery(apiKeysQuery);
  const { data: needsAuth } = useQuery(needsAuthQuery);
  const reloginCount = needsAuth?.length ?? 0;
  const marked = useSetupMarks(organizationId);
  const [openId, setOpenId] = useState<SetupStepId | null>(null);
  const agentNames = usedAgents(apiKeys);

  const onboardingDone = (id: string) => Boolean(onboarding?.steps.some((step) => step.id === id && step.done));

  const isDone = (id: SetupStepId) => {
    if (marked.includes(id)) return true;
    if (id === "agents") return agentNames.length > 0 || onboardingDone("agent");
    return onboardingDone("source") && reloginCount === 0;
  };

  const steps: SetupStepState[] = SETUP_STEPS.map((step, index) => {
    const previous = index > 0 ? SETUP_STEPS[index - 1] : null;
    return {
      ...step,
      index: index + 1,
      done: isDone(step.id),
      reachable: !previous || isDone(previous.id) || isDone(step.id),
    };
  });

  const currentStep = steps.find((step) => !step.done) ?? null;
  const loaded = Boolean(onboarding) && !keysPending;
  const [seenCurrentId, setSeenCurrentId] = useState<SetupStepId | null | undefined>(undefined);
  if (loaded && seenCurrentId !== (currentStep?.id ?? null)) {
    setSeenCurrentId(currentStep?.id ?? null);
    if (seenCurrentId === "agents" && openId === null && agentNames.length > 0 && !marked.includes("agents")) {
      setOpenId("agents");
    }
  }
  const activeId = openId ?? currentStep?.id ?? null;
  const completed = steps.filter((step) => step.done).length;

  const markDone = (id: SetupStepId) => {
    addSetupMark(organizationId, id);
    setOpenId(null);
  };

  const toggle = (id: SetupStepId) => setOpenId(id === activeId ? null : id);

  const keepOpen = (id: SetupStepId) => setOpenId(id);

  return {
    steps,
    activeId,
    currentStep,
    markDone,
    toggle,
    keepOpen,
    reloginCount,
    agentNames,
    isDone,
    completed,
    total: steps.length,
    finished: completed === steps.length,
    loaded,
  };
};
