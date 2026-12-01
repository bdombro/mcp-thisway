import type {
  ActivityCallView,
  ActivitySummaryView,
  ApiKeyView,
  CatalogView,
  MemoryGraphView,
  MemoryHealthView,
  MemoryListItemView,
  OnboardingView,
  Page,
  SkillListItemView,
  SkillView,
  SourcesSummaryView,
  SourceView,
} from "@mcp-thisway/shared";

const BASE_TS = Date.UTC(2026, 10, 18, 15, 30, 0);
const minsAgo = (mins: number) => new Date(BASE_TS - mins * 60_000).toISOString();
const hoursAgo = (hours: number) => minsAgo(hours * 60);
const daysAgo = (days: number) => hoursAgo(days * 24);

const FIXTURE_SOURCES = (
  [
    ["github", "https://api.githubcopilot.com/mcp/", 18, 14, hoursAgo(2), "github", "oauth"],
    ["linear", "https://mcp.linear.app/mcp", 14, 12, hoursAgo(4), "linear", "oauth"],
    ["notion", "https://mcp.notion.com/mcp", 6, 9, daysAgo(1), "notion", "oauth"],
    ["cloudflare-docs", "https://docs.mcp.cloudflare.com/mcp", 2, 5, daysAgo(2), "cloudflare", "none"],
    ["deepwiki", "https://mcp.deepwiki.com/mcp", 2, 3, daysAgo(1), null, "none"],
  ] as const
).map(
  ([name, url, toolCount, joinedDays, updatedAt, icon, auth]): SourceView => ({
    name,
    config: { kind: "mcp", url, headers: {} },
    status: "ok",
    error: null,
    toolCount,
    enabled: true,
    connectedAt: daysAgo(joinedDays),
    updatedAt,
    icon,
    auth,
    tokenUrl: null,
    oauthClientId: null,
    oauthClientScopes: [],
  }),
);

const FIXTURE_SOURCES_SUMMARY: SourcesSummaryView = {
  total: FIXTURE_SOURCES.length,
  tools: FIXTURE_SOURCES.reduce((sum, source) => sum + source.toolCount, 0),
  attention: 0,
};

const catalogItem = (
  id: string,
  name: string,
  description: string,
  url: string,
  icon: string | null,
  auth: "oauth" | "none",
) => {
  const source = FIXTURE_SOURCES.find((item) => item.name === id.replaceAll("_", "-"));
  return {
    id,
    name,
    description,
    url,
    icon,
    auth,
    tokenUrl: null,
    featured: false,
    installed: !!source,
    sourceName: source?.name ?? null,
    status: source?.status ?? null,
  };
};

const FIXTURE_CATALOG: CatalogView = {
  sections: [
    {
      id: "popular",
      title: "Popular",
      items: [
        catalogItem(
          "linear",
          "Linear",
          "Issues, projects, and team cycles.",
          "https://mcp.linear.app/mcp",
          "linear",
          "oauth",
        ),
        catalogItem(
          "github",
          "GitHub",
          "Repositories, issues, and pull requests.",
          "https://api.githubcopilot.com/mcp/",
          "github",
          "oauth",
        ),
        catalogItem(
          "notion",
          "Notion",
          "Pages, databases, and workspace search.",
          "https://mcp.notion.com/mcp",
          "notion",
          "oauth",
        ),
        catalogItem(
          "atlassian",
          "Atlassian",
          "Jira and Confluence in one place.",
          "https://mcp.atlassian.com/v1/mcp",
          "atlassian",
          "oauth",
        ),
        catalogItem(
          "stripe",
          "Stripe",
          "Customers, payments, and subscriptions.",
          "https://mcp.stripe.com",
          "stripe",
          "oauth",
        ),
        catalogItem(
          "google_calendar",
          "Google Calendar",
          "Events and calendars from your account.",
          "https://calendarmcp.googleapis.com/mcp/v1",
          "googlecalendar",
          "oauth",
        ),
      ],
    },
    {
      id: "dev",
      title: "Developer tools",
      items: [
        catalogItem(
          "vercel",
          "Vercel",
          "Deployments, projects, and build logs.",
          "https://mcp.vercel.com",
          "vercel",
          "oauth",
        ),
        catalogItem(
          "supabase",
          "Supabase",
          "Database tables, migrations, and logs.",
          "https://mcp.supabase.com/mcp",
          "supabase",
          "oauth",
        ),
        catalogItem(
          "sentry",
          "Sentry",
          "Errors, issues, and release health.",
          "https://mcp.sentry.dev/mcp",
          "sentry",
          "oauth",
        ),
        catalogItem(
          "cloudflare_docs",
          "Cloudflare Docs",
          "Search Cloudflare developer documentation.",
          "https://docs.mcp.cloudflare.com/mcp",
          "cloudflare",
          "none",
        ),
        catalogItem(
          "deepwiki",
          "DeepWiki",
          "Ask questions about any public repository.",
          "https://mcp.deepwiki.com/mcp",
          null,
          "none",
        ),
        catalogItem(
          "context7",
          "Context7",
          "Up-to-date library and framework docs.",
          "https://mcp.context7.com/mcp",
          null,
          "none",
        ),
      ],
    },
  ],
};

const FIXTURE_API_KEYS: ApiKeyView[] = [
  {
    id: "key_claude_code",
    name: "Claude Code",
    start: "rnl_7a9c",
    createdAt: daysAgo(14),
    lastRequest: minsAgo(4),
    recoverable: false,
  },
  {
    id: "key_cursor",
    name: "Cursor",
    start: "rnl_3f1e",
    createdAt: daysAgo(11),
    lastRequest: minsAgo(19),
    recoverable: false,
  },
  {
    id: "key_codex",
    name: "Codex",
    start: "rnl_8b2d",
    createdAt: daysAgo(8),
    lastRequest: hoursAgo(3),
    recoverable: false,
  },
  {
    id: "key_grok",
    name: "Grok",
    start: "rnl_5c4a",
    createdAt: daysAgo(4),
    lastRequest: daysAgo(1),
    recoverable: false,
  },
];

const FIXTURE_MEMORIES: MemoryListItemView[] = [
  {
    slug: "architecture-decisions",
    name: "Architecture decisions",
    description: "Core gateway boundaries, SQLite storage layout, and OAuth token isolation.",
    type: "project",
    pinned: true,
    linkCount: 4,
    backlinkCount: 3,
    updatedAt: hoursAgo(2),
  },
  {
    slug: "api-conventions",
    name: "API conventions",
    description: "Result<T> envelope, Zod request validation, and error code conventions across /v1 routes.",
    type: "reference",
    pinned: true,
    linkCount: 3,
    backlinkCount: 4,
    updatedAt: hoursAgo(6),
  },
  {
    slug: "release-checklist",
    name: "Release checklist",
    description: "Pre-release verification steps: typecheck, unit tests, Just service restart, and smoke calls.",
    type: "project",
    pinned: false,
    linkCount: 3,
    backlinkCount: 1,
    updatedAt: daysAgo(1),
  },
  {
    slug: "linear-triage-rules",
    name: "Linear triage rules",
    description: "Always assign team prefix, link related PRs, and avoid closing issues without reproduction notes.",
    type: "feedback",
    pinned: true,
    linkCount: 2,
    backlinkCount: 2,
    updatedAt: daysAgo(2),
  },
  {
    slug: "mcp-gateway-setup",
    name: "MCP gateway setup",
    description: "Shared endpoint configuration for Claude Code, Cursor, Codex, and Grok via mcp-thisway.",
    type: "reference",
    pinned: false,
    linkCount: 2,
    backlinkCount: 3,
    updatedAt: daysAgo(3),
  },
  {
    slug: "code-review-preferences",
    name: "Code review preferences",
    description: "Prefer small focused diffs, explicit error handling, and deterministic tests without network calls.",
    type: "user",
    pinned: false,
    linkCount: 2,
    backlinkCount: 2,
    updatedAt: daysAgo(4),
  },
];

const FIXTURE_MEMORY_HEALTH: MemoryHealthView = {
  staleDays: 30,
  stale: [],
  brokenLinks: [{ from: "release-checklist", to: "legacy-deploy" }],
  isolated: [{ slug: "scratch-notes", name: "Scratch notes", updatedAt: daysAgo(9) }],
  total: FIXTURE_MEMORIES.length,
};

const FIXTURE_MEMORY_GRAPH: MemoryGraphView = {
  nodes: FIXTURE_MEMORIES.map((item) => ({
    slug: item.slug,
    name: item.name,
    type: item.type,
    pinned: item.pinned,
    degree: item.linkCount + item.backlinkCount,
  })),
  edges: [
    { source: "architecture-decisions", target: "api-conventions" },
    { source: "architecture-decisions", target: "mcp-gateway-setup" },
    { source: "architecture-decisions", target: "code-review-preferences" },
    { source: "release-checklist", target: "architecture-decisions" },
    { source: "linear-triage-rules", target: "release-checklist" },
    { source: "mcp-gateway-setup", target: "linear-triage-rules" },
  ],
};

const FIXTURE_SKILL: SkillView = {
  slug: "code-review",
  name: "Code Review",
  description: "Review pull requests for correctness, edge cases, and test coverage before merging.",
  enabled: true,
  fileCount: 3,
  updatedAt: hoursAgo(5),
  createdAt: daysAgo(18),
  body: [
    "# Code Review",
    "",
    "When reviewing a pull request or local diff:",
    "",
    "1. Check correctness and failure modes before style.",
    "2. Verify input validation, auth boundaries, and error handling.",
    "3. Confirm tests cover new branches without hitting live networks.",
    "4. Keep feedback concise, actionable, and grounded in exact file paths.",
  ].join("\n"),
  files: [
    { path: "SKILL.md", size: 1240 },
    { path: "references/checklist.md", size: 860 },
    { path: "scripts/check-diff.sh", size: 420 },
  ],
};

const FIXTURE_SKILLS_PAGE: Page<SkillListItemView> = {
  items: [
    {
      slug: FIXTURE_SKILL.slug,
      name: FIXTURE_SKILL.name,
      description: FIXTURE_SKILL.description,
      enabled: FIXTURE_SKILL.enabled,
      fileCount: FIXTURE_SKILL.fileCount,
      updatedAt: FIXTURE_SKILL.updatedAt,
    },
  ],
  nextCursor: null,
  total: 1,
};

const FIXTURE_ACTIVITY_CALLS: ActivityCallView[] = [
  {
    id: 108,
    source: "linear",
    tool: "list_issues",
    ok: true,
    durationMs: 142,
    createdAt: minsAgo(3),
    keyId: "key_claude_code",
    keyName: "Claude Code",
  },
  {
    id: 107,
    source: "github",
    tool: "get_pull_request",
    ok: true,
    durationMs: 196,
    createdAt: minsAgo(8),
    keyId: "key_cursor",
    keyName: "Cursor",
  },
  {
    id: 106,
    source: "notion",
    tool: "search",
    ok: true,
    durationMs: 224,
    createdAt: minsAgo(15),
    keyId: "key_claude_code",
    keyName: "Claude Code",
  },
  {
    id: 105,
    source: "cloudflare-docs",
    tool: "search_cloudflare_documentation",
    ok: true,
    durationMs: 118,
    createdAt: minsAgo(27),
    keyId: "key_codex",
    keyName: "Codex",
  },
  {
    id: 104,
    source: "github",
    tool: "list_commits",
    ok: true,
    durationMs: 164,
    createdAt: minsAgo(41),
    keyId: "key_cursor",
    keyName: "Cursor",
  },
  {
    id: 103,
    source: "linear",
    tool: "save_issue",
    ok: false,
    durationMs: 312,
    createdAt: hoursAgo(2),
    keyId: "key_grok",
    keyName: "Grok",
  },
  {
    id: 102,
    source: "deepwiki",
    tool: "ask_question",
    ok: true,
    durationMs: 285,
    createdAt: hoursAgo(3),
    keyId: "key_codex",
    keyName: "Codex",
  },
  {
    id: 101,
    source: "github",
    tool: "get_file_contents",
    ok: true,
    durationMs: 95,
    createdAt: hoursAgo(5),
    keyId: "key_claude_code",
    keyName: "Claude Code",
  },
];

const ranked = (name: string, calls: number) => ({ name, calls, share: calls / 148 });
const FIXTURE_ACTIVITY_SUMMARY: ActivitySummaryView = {
  days: 7,
  calls: 148,
  errors: 3,
  errorRate: 3 / 148,
  changePercent: 18,
  averageMs: 184,
  daily: [
    { day: daysAgo(6).slice(0, 10), calls: 16, context: 5, errors: 0 },
    { day: daysAgo(5).slice(0, 10), calls: 21, context: 7, errors: 1 },
    { day: daysAgo(4).slice(0, 10), calls: 19, context: 6, errors: 0 },
    { day: daysAgo(3).slice(0, 10), calls: 24, context: 9, errors: 0 },
    { day: daysAgo(2).slice(0, 10), calls: 22, context: 8, errors: 0 },
    { day: daysAgo(1).slice(0, 10), calls: 27, context: 10, errors: 0 },
    { day: daysAgo(0).slice(0, 10), calls: 19, context: 7, errors: 1 },
  ],
  byKind: [ranked("connectors", 98), ranked("memories", 29), ranked("skills", 21)],
  bySource: [
    ranked("github", 54),
    ranked("linear", 42),
    ranked("notion", 28),
    ranked("cloudflare-docs", 14),
    ranked("deepwiki", 10),
  ],
  topTools: [
    ranked("linear.list_issues", 31),
    ranked("github.get_pull_request", 26),
    ranked("notion.search", 22),
    ranked("github.list_commits", 17),
  ],
  recentSkills: [{ name: "code-review", calls: 21, lastUsedAt: hoursAgo(2) }],
  recentMemories: [
    { name: "architecture-decisions", calls: 16, lastUsedAt: hoursAgo(1) },
    { name: "api-conventions", calls: 13, lastUsedAt: hoursAgo(4) },
  ],
};

const FIXTURE_ONBOARDING: OnboardingView = {
  steps: [
    { id: "source", label: "Connect a source", done: false, to: "/connectors" },
    { id: "api_key", label: "Create an API key", done: true, to: "/api-keys" },
    { id: "agent", label: "Connect an agent", done: false, to: "/setup" },
  ],
  completed: 1,
  total: 3,
};

export function matchFeatureFixture(url: URL): unknown | undefined {
  const path = url.pathname;

  if (path === "/v1/sources") {
    return url.searchParams.get("status") === "needs_auth" ? [] : FIXTURE_SOURCES;
  }
  if (path === "/v1/sources/summary") return FIXTURE_SOURCES_SUMMARY;
  if (path === "/v1/onboarding") return FIXTURE_ONBOARDING;
  if (path === "/v1/api-keys") return FIXTURE_API_KEYS;

  if (path === "/v1/catalog") {
    const query = (url.searchParams.get("query") ?? "").trim().toLowerCase();
    if (!query) return FIXTURE_CATALOG;
    return {
      sections: FIXTURE_CATALOG.sections
        .map((section) => ({
          ...section,
          items: section.items.filter((item) =>
            `${item.id} ${item.name} ${item.description}`.toLowerCase().includes(query),
          ),
        }))
        .filter((section) => section.items.length > 0),
    } satisfies CatalogView;
  }

  if (path === "/v1/memories") {
    const query = (url.searchParams.get("query") ?? "").trim().toLowerCase();
    const type = url.searchParams.get("type");
    const pinned = url.searchParams.get("pinned") === "true";
    const items = FIXTURE_MEMORIES.filter((item) => {
      if (type && item.type !== type) return false;
      if (pinned && !item.pinned) return false;
      if (query && !`${item.name} ${item.description} ${item.slug}`.toLowerCase().includes(query)) return false;
      return true;
    });
    return { items, nextCursor: null, total: items.length } satisfies Page<MemoryListItemView>;
  }
  if (path === "/v1/memories/health") return FIXTURE_MEMORY_HEALTH;
  if (path === "/v1/memories/graph") return FIXTURE_MEMORY_GRAPH;

  if (path === "/v1/skills") return FIXTURE_SKILLS_PAGE;
  if (path === "/v1/skills/code-review") return FIXTURE_SKILL;

  if (path === "/v1/activity/summary") return FIXTURE_ACTIVITY_SUMMARY;
  if (path === "/v1/activity/calls") {
    return {
      items: FIXTURE_ACTIVITY_CALLS,
      nextCursor: null,
      total: FIXTURE_ACTIVITY_CALLS.length,
    } satisfies Page<ActivityCallView>;
  }

  return undefined;
}
