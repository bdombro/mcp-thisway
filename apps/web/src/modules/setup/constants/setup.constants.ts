import { CLIENT_SNIPPETS } from "@/modules/api-keys/constants/client-snippets.constants";
import type { SetupStepDefinition } from "@/modules/setup/types/setup.types";

export const SETUP_STEPS: SetupStepDefinition[] = [
  {
    id: "agents",
    title: "setup.steps.agents.title",
    description: "setup.steps.agents.description",
    doneSummary: "setup.steps.agents.doneSummary",
    skip: "setup.skip",
  },
  {
    id: "accounts",
    title: "setup.steps.accounts.title",
    description: "setup.steps.accounts.description",
    doneSummary: "setup.steps.accounts.doneSummary",
    skip: "setup.later",
  },
];

export const AGENT_POLL_MS = 3000;

export const AGENT_KEY_SEPARATOR = " · ";

export const DEFAULT_PROMPT_AGENT = "Cursor";

export const TIMELINE_EASE = [0.22, 1, 0.36, 1] as const;

const snippetLogo = (client: string) => CLIENT_SNIPPETS.find((snippet) => snippet.client === client)?.logo ?? null;

const singleLogo = (path: string) => ({ light: path, dark: path });

export const AGENT_LOGOS: Record<string, { light: string; dark: string; scale?: number } | null> = {
  claude: snippetLogo("Claude Code"),
  codex: snippetLogo("Codex"),
  grok: snippetLogo("Grok"),
  cursor: snippetLogo("Cursor"),
  gemini: snippetLogo("Gemini"),
  antigravity: snippetLogo("Antigravity"),
  opencode: snippetLogo("OpenCode"),
  kimi: singleLogo("/logos/kimi.png"),
  hermes: singleLogo("/logos/hermes.png"),
  openclaw: singleLogo("/logos/openclaw.png"),
  mausbot: singleLogo("/logos/mausbot.png"),
};
