# Common implementation context

## Project

Toolway is a Bun monorepo with a shared Zod/domain package, Hono + SQLite API, React dashboard, CLI, and no hosted OAuth worker. D1 changes product-owned identity and local state while preserving the MCP protocol, provider endpoints, Better Auth flow, and unrelated routes.

## Inputs

This context consumes [design](../design/), [architecture](../architecture/), and the [requirement ledger](../architecture/requirements.yaml).

## Invariants

- Workers modify only owned files and implement only the rendered contract.
- Preserve genuine MCP terminology: `mcp`, MCP server/client, `kind: "mcp"`, `/v1/mcp`, SDK classes, and protocol prose.
- Product name is `toolway`; packages are `@toolway/*`; runtime has no old aliases, env fallbacks, legacy paths, redirect shims, or dual encryption readers.
- Direct OAuth uses `PUBLIC_URL` plus the validated callbackPath. The default remains `/v1/oauth/callback`; `/callback` remains accepted.
- OAuth state is an opaque attempt id. Exact redirect URI and PKCE verifier come from that attempt, never current mutable config.
- New API keys use `tw_`; existing `rnl_` values continue to verify because stored credentials are compared as full values.
- Preserve one origin, one normal Bun listener, direct provider requests, and distinct callback/provider/exchange errors.
- Do not run checks until implementation Phase 3.

## Path and symbol map (refactors only)

| Old | New | Rule |
| --- | --- | --- |
| `mcp-thisway` | `toolway` | Product command, root package, visible identity, GitHub/project identity |
| `@mcp-thisway/*` | `@toolway/*` | Workspace package imports and filters |
| `MCP_THISWAY_*` | `TOOLWAY_*` | Environment and config fields; no old fallback |
| `bin/mcp-thisway` | `bin/toolway` | Exact launcher move |
| `bin/mcp-thisway-add` | `bin/toolway-add` | Exact helper move |
| `bin/mcp-thisway-server` | `bin/toolway-server` | Exact server move |
| `apps/cli/src/services/mcp-thisway-api.service.ts` | `apps/cli/src/services/toolway-api.service.ts` | Exact module move; importers depend on T002 |
| `runelay.db` / `runeley.db` | `toolway.db` | One-time file migration only; final runtime does not read legacy names |
| `runeley:sources:` / `runelay:sources:` | `toolway:sources:` | Old derivation exists only in the executed disposable migrator evidence |
| `runelay-*` browser keys | `toolway-*` browser keys | Copy/reset once, then no old reader |
| reserved source `runelay` | `toolway`-owned internal source | Rewrite stored activity rows during migration |
| `rnl_` | `tw_` | New issuance only; old full keys remain valid |
| `io.github.bdombro.mcp-thisway.server` | Toolway launchd label | Use the same owner namespace with toolway product identity |
| `claudeCompat` | optional `callbackPath` | Reject the old shape; no alias |
| broker/CIMD/relay state | direct OAuth attempt | Delete old state readers after migration |
| `OAUTH_CLIENT_NAME = mcp-thisway` | `toolway` | Provider registration/client identity |

### Exact environment map

`MCP_THISWAY_SECRET, MCP_THISWAY_DATA, MCP_THISWAY_REQUIRE_EXISTING_DB, MCP_THISWAY_ENABLE_EXECUTE, MCP_THISWAY_ENABLE_STDIO, MCP_THISWAY_ALLOW_PRIVATE_URLS, MCP_THISWAY_SETUP_TOKEN, MCP_THISWAY_RATE_LIMIT_PER_MINUTE, MCP_THISWAY_OAUTH_BROKER_URL, MCP_THISWAY_GOOGLE_CLIENT_ID, MCP_THISWAY_GITHUB_CLIENT_ID, MCP_THISWAY_URL, MCP_THISWAY_API_KEY, MCP_THISWAY_HOME, MCP_THISWAY_MEMORY_DIR, MCP_THISWAY_SKILLS_DIR, MCP_THISWAY_SKIP_KEYCHAIN, MCP_THISWAY_NO_MOTION, MCP_THISWAY_ORG_*` become their direct `TOOLWAY_*` counterparts, except `MCP_THISWAY_OAUTH_BROKER_URL` is removed rather than renamed.

## Frozen OAuth contract

- `callbackPath?: string`; omitted/empty maps to `/v1/oauth/callback`.
- Shared validator rejects full URLs, relative paths, query, fragment, traversal, encoded separator/authority ambiguity, protected API/auth/dashboard/static collisions.
- Shared formatter: `new URL(effectiveCallbackPath, normalized PUBLIC_URL).href` with local-path validation already complete.
- Attempt: `id, organizationId, sourceName, sealedVerifier, redirectUri, createdAt`.
- Start: create attempt before authorization navigation. Complete: load by id, verify request path/source, exchange with saved redirect URI, consume exactly once, then connect.
