# Common implementation context

## Project

Toolway is a Bun monorepo: `packages/shared` (Zod schemas, error catalog), `apps/api` (Hono API over SQLite, MCP gateway), `apps/web` (dashboard), `apps/cli` (`toolway` CLI). E3 gives the CLI dashboard parity through noun/verb commands over `/v1` routes, binds CLI keys to users, and adds tool detail and a reconnect cooldown to the API. Pre-release on one machine: no aliases, compat shims, or migrations.

## Inputs

This context consumes [design](../design/), [architecture](../architecture/), and the [requirement ledger](../architecture/requirements.yaml).

## Invariants

Workers modify only owned files and implement only the rendered contract. They must not refactor adjacent code, expand scope, run checks before Phase 3, or weaken upstream requirements. These are trust boundaries, not style tips.

Do not run checks until implementation Phase 3.

Follow AGENTS.md: one-line `/** ... */` JSDoc on every property of touched or new contract types; comments only where the reason isn't apparent.

## Path and symbol map (refactors only)

| Old | New |
| --- | --- |
| `GET /v1/api-keys/:id/secret` | `GET /v1/api-keys/:id/reveal` |
| `toolway import` (`apps/cli/src/commands/import.command.ts`) | `toolway sources add` (`apps/cli/src/commands/sources.command.ts`) |
| `toolway skills add` | `toolway skills install` |
| `authed` (private, `toolway-api.service.ts`) | `callApi` (exported) |
| `COMMAND_ALIASES` | deleted |
| JSON `{ ok: true, ... }` / `{ ok: false, error }` | payload only / `{ error: { code, message } }` |
