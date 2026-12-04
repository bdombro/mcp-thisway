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
bun run test
bun run typecheck
bun run build
bun run build:cli
rg -n 'COMMAND_ALIASES|/secret"|skills add|toolway import' apps docs README.md && exit 1 || true
test ! -e apps/cli/src/commands/import.command.ts
node /Users/briandombrowski/.agents/skills/epic/plan/sync-status.ts .agents/epics/E3__http_api_cli_parity/plans/P1__cli_parity architecture
node /Users/briandombrowski/.agents/skills/epic/plan/validate-lifecycle.ts .agents/epics/E3__http_api_cli_parity/plans/P1__cli_parity architecture
```

## Completion

Architecture is complete only when every design requirement maps to architecture topics and frozen task checks, every `A<n>` decision maps to task checks, and every `unsatisfied` value is `null`. Before sign-off, every machine check in `gate.yaml` must have validator-backed evidence, and every human check must have the exact rationale reviewed and approved by the user.
