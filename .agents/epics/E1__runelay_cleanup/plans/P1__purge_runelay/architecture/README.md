# Architecture

This directory owns the shared plan's technical decisions, topics, requirement coverage, and frozen file+test task templates. It stays immutable once signed off; `implementation` renders briefs and tracks live run status under `implementation/`.

Status: ✅ complete
**Architecture Gate: ✅ verified**

Status key: ⬜ open · 🛑 blocked · ✅ verified

## System overview

- [architecture.md](architecture.md)

## Coverage

- [requirements.yaml](requirements.yaml)
- [gate.yaml](gate.yaml)

## Topics

- [topics/](topics/)

## Frozen task templates

- [common-context.md](common-context.md)
- [task-types/](task-types/)
- [tasks/](tasks/)

## Verification commands

Run only in `implementation` Phase 3:

```sh
bun test packages/shared/src/sources/__tests__/oauth-callback.test.ts
bun test apps/api/src/modules/oauth/repositories/__tests__/oauth-attempt.repository.test.ts apps/api/src/modules/oauth/routes/__tests__/oauth-attempts.routes.test.ts apps/api/src/modules/oauth/routes/__tests__/oauth-custom-client.routes.test.ts apps/api/src/modules/oauth/routes/__tests__/oauth.routes.test.ts apps/api/src/modules/oauth/routes/__tests__/google-oauth.routes.test.ts
bun test apps/api/src/modules/system/__tests__/system.routes.test.ts apps/api/src/modules/sources/routes/__tests__/sources.routes.test.ts apps/api/src/modules/catalog/routes/__tests__/catalog.routes.test.ts apps/web/src/modules/sources/components/__tests__/oauth-client-fields.test.tsx
bun run typecheck
bun run build
bun run build:cli
just screenshots
rg -n -i --hidden --glob '!.git/**' --glob '!.agents/**' --glob '!node_modules/**' --glob '!dist/**' --glob '!CHANGELOG.md' --glob '!LICENSE' 'runelay|runeley|auth\.runelay\.com|runelay\.com|Andsu-dev|Ov23liw340PORVAxgqkO|runelay-oauth-broker|mcp-thisway|MCP_THISWAY|@mcp-thisway' . && exit 1 || true
rg -n 'cdn\.simpleicons\.org|fonts\.googleapis\.com|3118|claudeCompat|MCP_THISWAY_OAUTH_BROKER_URL' apps packages docs .env.example .github justfile bin package.json && exit 1 || true
test ! -d apps/oauth-broker
test "$(rg -n 'Bun\.serve' apps/api/src/index.ts | wc -l | tr -d ' ')" = 1
node /Users/briandombrowski/.agents/skills/epic/plan/sync-status.ts .agents/epics/E1__runelay_cleanup/plans/P1__purge_runelay architecture
node /Users/briandombrowski/.agents/skills/epic/plan/validate-lifecycle.ts .agents/epics/E1__runelay_cleanup/plans/P1__purge_runelay architecture
```

## Completion

Architecture is complete only when every design requirement maps to architecture topics and frozen task checks, every `A<n>` decision maps to task checks, and every `unsatisfied` value is `null`. Before sign-off, every machine check in `gate.yaml` must have validator-backed evidence, and every human check must have the exact rationale reviewed and approved by the user.
