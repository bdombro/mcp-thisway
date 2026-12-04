import type { OnboardingStepView } from "@toolway/shared";

export const RANKING_LIMIT = 10;

export const ONBOARDING_STEPS: Omit<OnboardingStepView, "done">[] = [
  { id: "source", label: "Conecte sua primeira conta", to: "/setup" },
  { id: "api_key", label: "Crie uma chave de API", to: "/setup" },
  { id: "agent", label: "Use o Toolway no seu agente", to: "/setup" },
];

export const EMPTY_TOTALS = { calls: 0, errors: 0, errorRate: 0, changePercent: null, averageMs: null };

export const RESERVED_SOURCES = {
  /** Activity attributed to skill tools. */
  skills: "skills",
  /** Activity attributed to memory tools. */
  memories: "memories",
  /** Activity attributed to built-in gateway tools. */
  toolway: "toolway",
} as const;
