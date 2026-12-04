# AGENTS.md — toolway

Toolway is a Bun monorepo (`packages/shared`, `apps/api`, `apps/web`, `apps/cli`) providing a unified MCP gateway, web dashboard, and CLI backed by SQLite (`bun:sqlite`).

## Backward compat and breaking changes

This app is pre-release and only running on this machine, so all changes should be optimized for that use-case and never include backward compat features and instead include one-shot, temporary, disposable upgrade scripts/methods for the current system.

## Working style & guidance

Help the user pick up work without reconstructing the conversation. Lead with what changed, whether it changes their next move, and whose move it is. Put the evidence within reach without making them read it to find the point. If there is no action for them, say so.

The user owns editorial and product decisions. The lead working directly with them writes the guidance, decisions, and exceptions that come out of that conversation. Delegate implementation and source gathering, not editorial authorship. Give workers the agreed behavior and its rationale; if a brief leaves a judgment unresolved, flag it and settle it with the user rather than guessing.

Record a choice once, where a future edit could break it. State the choice and why it matters. Distinguish:

- **Rule:** Follow it until changed. An implementation shortcut is not an exception.
- **Default:** Follow it unless the stated exception applies.
- **Open:** Still under discussion. A "maybe" in chat is not an instruction to change the codebase.

Keep repo-wide choices here and section-specific choices beside the owning module. When a choice changes, update its owning text; don't leave two competing instructions. Don't create a wrapper or decision-log entry just to hold a comment.

Whenever you add or revise this file, echo the added or changed wording in chat and link to the exact location. Do not summarize away wording that the user asked agents to follow.

Don't echo the user's request or announce routine lookups. Report what you found, what changed, or what needs their decision.

Comment only when the reason or exception isn't apparent. Describe what a future edit must preserve, not today's literal color, size, or implementation steps.

Use JSDoc (`/** ... */`) directly above TS/TSX types, object properties, and declarations to document their contracts in editor hovers. Every named property on any TypeScript contract, interface, or type used for rows, inputs, options, results, projections, props, or app/domain state gets its own `/** ... */` immediately above it, whether exported or not. Keep each JSDoc to one short line (`/** ... */`); explain meaning (and units, absence/null, or side effects only when non-obvious) without repeating the property's type or name. Use standard DOM/Web types (`Window`, `Document`, `HTMLElement`, `MouseEvent`, `Pick<...>`) instead of creating custom structural DOM interfaces; keep test doubles confined to test files. This applies to existing touched contracts and new ones. Document a property on its defining type, not on every object literal. Keep `//` for rationale that applies to a particular branch rather than the declaration as a whole.

## Commands

- `bun run dev` — start `@toolway/api` and `@toolway/web` in watch mode
- `bun run typecheck` — run TypeScript across all workspaces (`tsc --noEmit`)
- `bun run test` — run tests across all workspaces (`bun --filter '*' test`)
- `bun run build` — build production `@toolway/web` assets (`apps/web/dist`)
- `bun run build:cli` — compile standalone CLI binaries (`dist/cli/`)
- `just install` — build web assets, link the local commands, and install the `io.github.bdombro.toolway.server` launchd service
- `just update` — build web assets and restart the launchd service (`just restart` restarts without rebuilding)

## README screenshots

After branding or dashboard changes, run `just screenshots`. It builds the web app, starts a loopback-only demo with a disposable database and fake account, and captures the overview in both themes at 2400×1500 and six dark-mode feature stills at 1600×1000. It does not read `.env` or use the installed service.

Run `bunx playwright install chromium` once after installing dependencies, and have `cwebp` on `PATH`. Inspect the overview images in `docs/images/` and the stills in `docs/images/features/` for current branding, correct themes, and demo-only data.

## Layout

- `packages/shared/` (`@toolway/shared`) — Zod schemas, shared API/domain view types, `Result` helpers, and error catalog
- `apps/api/` (`@toolway/api`) — Hono HTTP API, SQLite schema/repositories, MCP/OpenAPI/Google connectors, OAuth flows, and MCP gateway server
- `apps/web/` (`@toolway/web`) — React 19 + TanStack Router + TanStack Query + Tailwind v4 dashboard (`modules/` organized by domain)
- `apps/cli/` (`@toolway/cli`) — `toolway` CLI commands, agent config onboarding, and API client

## Rules

1. **Keep the changelog current:** Record user-facing changes and releases in [CHANGELOG.md](CHANGELOG.md). Link to it from [README.md](README.md) instead of duplicating the version history.
2. Skip test runs for benign changes such as comments, docs, wording, or cosmetic tweaks. When behavior changes, run targeted tests and relevant verification (`bun run typecheck`, targeted `bun test`, and `bun run build` / `just update` when web or API runtime assets change).
3. Do not commit, stage, unstage, or push unless explicitly requested.
4. A question or shared idea (`Idea: ...`) is not an instruction to change files or state. Answer or offer feedback and stop unless explicitly asked to implement it.
5. Do not infer security or privacy policy. Preserve requested capabilities; ask before adding new storage, transmission, identity, or tracking behavior.
6. Preserve native links and forms before adding browser enhancement, expose pending states, allow reset recovery, and keep field-specific errors distinct from form-wide errors.
7. Reuse existing shared UI primitives, Tailwind tokens, and i18n keys (`apps/web/src/modules/*/i18n.ts`) before introducing bespoke styling or copy.
8. Keep route files (`apps/web/src/routes/`) as thin mounts passing params/loaders to feature module components; keep API routes (`apps/api/src/modules/*/routes/`) thin over services and repositories.
9. Do not add backward-compatibility aliases, redirects, or migrations unless explicitly requested.
10. Never import, read, serve, or depend on `.agents/` from production source, builds, or tests.

### Ownership and placement

1. One owning concept per file.
2. Colocate code by change reason, not by file type or visual category.
3. Share behavior, not categories. A shared module needs at least two real consumers; don't extract code only because it looks similar or belongs to a broad category.
4. Make domain and persistence boundaries explicit. Keep domain rules with their owner and keep storage details out of components that do not own persistence.
5. Path names reveal the owner.
6. Acceptance checks ownership, dependency direction, and the next likely edits, not just tests.
7. When introducing a shared module, name its concrete consumers in the completion report.
