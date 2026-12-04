---
id: api
parent: null
requirements:
  - D1/R3
  - D1/R4
  - D1/R6
  - D1/R7
  - D1/R8
status: complete
---

# HTTP API seams for CLI parity

## Scope

Server-side changes the CLI needs: user-bound keys, unredacted secret round-trips, partial source PATCH, key-capable organization routes, tool detail lookup, the reconnect cooldown, the reveal route rename, and the usage error code. CLI behavior is owned by [cli](cli.md).

## Decision

<a id="A1"></a>A1: CLI-approved keys carry `metadata.userId` and authenticate as `authMethod: "user_key"` with the user and role resolved per request.

`approveCliAuth` passes `{userId}` as better-auth key metadata (`enableMetadata: true`). Agent keys (`issueAgentApiKey`, dashboard-created keys) keep no metadata. One key-resolution helper in `authenticate.ts` serves `requireOrganization`, `requireSession`, and `requireAccount`: it verifies the bearer, reads `metadata.userId`, loads the user (`findUser`) and membership role (`findMembershipRole`) on every request, and applies the existing rate limit and non-MCP audit. A user key whose user or membership is gone gets `FORBIDDEN`; agent keys still get `SESSION_REQUIRED` from session/account routes. `AuthMethod` becomes `"session" | "api_key" | "user_key"`, and `SessionEnv` widens `apiKeyId` and `authMethod`.

<a id="A2"></a>A2: Only agent keys see redacted secrets; stdio policy accepts sessions and user keys.

Source GET redaction tests `authMethod === "api_key"`. `source-policy.service.ts` permits stdio for `session` or `user_key` callers whose role is owner/admin.

<a id="A3"></a>A3: Source PATCH accepts a partial config and merges it onto the stored config without dropping secrets.

`updateSourceSchema.config` becomes a loose record. The service merges top-level fields onto `current.config`; a provided `headers`/`query`/`env` record replaces the stored record except entries whose value is the exported `HIDDEN` marker (`••••••`), which keep the stored value; omitted records stay untouched. The merged result is validated with `sourceConfigSchema` and fails with `INVALID_INPUT`. The web client keeps sending full configs, which are valid patches.

<a id="A4"></a>A4: Organization list/create/rename/remove accept user keys; `/active` stays session-only.

With A1 the account routes see `user`/`userId` for user keys. `createOrganization` passes `body.userId` so better-auth creates the org without session headers. `POST /active` keeps `requireSession` semantics by rejecting non-session callers, because switching the cookie session's active org has no key meaning; the CLI's `orgs use` re-runs login instead.

<a id="A5"></a>A5: Tool detail is `GET /v1/tools/:target`, and `schemas=true` lifts the search detail limit.

The route calls `findTool` and returns `{name, description, inputSchema}`, with `TOOL_NOT_FOUND` for unknown targets and English error text. `toolSearchSchema` and `SearchToolsInput` gain optional `schemas`; `search.service.ts` sets `detailed = schemas || matches.length <= SEARCH_DETAIL_LIMIT`. The MCP `search_tools` tool keeps its current input (no `schemas`).

<a id="A6"></a>A6: Errored sources are skipped by bulk tool listing for a 60-second cooldown keyed on `updated_at`.

`listLiveTools` skips reconnecting a source with `status === "error"` while `now - updatedAt < SOURCE_RETRY_COOLDOWN_MS` (60 000, in `gateway.constants.ts`) and leaves it out of results. After the cooldown it reconnects; success sets status `ok`, failure refreshes `updated_at`. Explicit test, edit, login, and call paths do not consult the cooldown.

<a id="A7"></a>A7: Key secret reveal moves from `GET /v1/api-keys/:id/secret` to `GET /v1/api-keys/:id/reveal`.

The web client and tests move with it; no alias remains.

<a id="A8"></a>A8: The shared error catalog gains `USAGE` (HTTP 400) for CLI usage errors.

The CLI maps `USAGE` to exit 2 and every other error to exit 1; the API never emits it.

**✅ Decision status — complete**

**Design evidence**

- [D1/R3](../../design/D1_cli_parity.md#R3) — tool detail route and schemas flag
- [D1/R4](../../design/D1_cli_parity.md#R4) — unredacted user-key GET and secret-preserving PATCH
- [D1/R6](../../design/D1_cli_parity.md#R6) — reveal route and org management with keys
- [D1/R7](../../design/D1_cli_parity.md#R7) — per-request user binding for CLI keys
- [D1/R8](../../design/D1_cli_parity.md#R8) — reconnect cooldown

**How it carries forward**

API tasks land in Phase 1 so CLI command tasks in Phase 2 can rely on stable routes and auth semantics.

## Alternatives considered

- A `userId` column on the key table: rejected because better-auth owns that schema and metadata is supported natively.
- Snapshotting role into the key at approval: rejected by R7 (role changes apply immediately).
- A separate unredacted endpoint: rejected; the caller's auth method already distinguishes users from agents.
- Strict full-config PATCH: rejected because R4 requires partial patches to keep secrets.

## Evidence

- `@better-auth/api-key` 1.7.28 accepts `metadata` on create and returns it on verify when `enableMetadata` is set.
- `issueAgentApiKey` passes the org owner's `userId`, so the key's own `userId` cannot distinguish user keys from agent keys.
- `search.service.ts` already gates detail on `SEARCH_DETAIL_LIMIT`.

## Constraints and consequences

- Existing CLI keys have no metadata and act as agent keys until the user re-runs `toolway login`.
- Membership lookups add one query per user-key request.

## Requirements covered

D1/R3, D1/R4, D1/R6, D1/R7, D1/R8.

## Limitations and non-claims

- No change to MCP gateway auth or agent key behavior.
- No cooldown for explicit calls.

## Open items

- None.
