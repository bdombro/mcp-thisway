<!-- Rule: This is a technical contract design spec. Define required capabilities, interfaces, invariants, compatibility, and observable failure behavior. Name existing files, entry points, or modules when they ground the change; leave new file layouts, repository structure, and task breakdown to architecture. Link to numbered UI/TUI requirements rather than duplicating UI flows. -->
<!-- Rule: Save as D<n>_<underscored_title>.md; allocate the next unused document ID across the plan. Keep the ID and filename stable. -->
<!-- Rule: Keep this section order: Overview -> Current System -> Non-Goals -> Tech Previews -> Requirements -> Proposed Requirements (draft only) -> Suggested Requirements (draft only) -> Supporting Material -> Open Questions (draft only). Preserve these rule comments. -->

# D1: CLI Parity Technical Design

<!-- Rule: Follow docs/document-authoring.md for presentation, richness, pruning, and review. -->

## Overview

<!-- Rule: In 2-4 sentences, describe the technical capability, upstream UI/product driver, and externally observable boundaries. Link to the UI spec if one exists. -->
<!-- Rule: State why this work is happening now, what pain or risk it addresses, and what changes after it succeeds. Then name the actors, inputs, outputs, environments, and preserved behavior. A reader should not need chat history to understand the design. -->

Anything you can do in the dashboard, you'll be able to do with `toolway <noun> <verb>` or with curl and a key. The HTTP API already covers almost every dashboard action. What's missing is CLI commands for most of them, user-bound CLI key identity for session-gated routes, and frictionless secret handling on edits. The commands are thin wrappers over the existing routes, with `--json` everywhere, in this order: tool discovery and schema inspection, then connectors, then memories, skills, catalog, context, keys and orgs.

It's happening now because [E4 script connectors](../../../../E4__script_connectors/README.md) is backend-first. Script connectors need to be created, edited and tested before any form exists, and it should be possible to do that without hand-written curl. After this ships, new backend features get a CLI surface by default, and the dashboard is one client among three.

No compatibility is kept: the app is pre-release and runs on one machine, so existing commands, flags and routes may be renamed or reshaped to fit, with no aliases, shims or migrations.

**Design Feasibility: ✅ verified**

## Current System

<!-- Rule: Record current capabilities, constraints, known failure modes, data/config contracts, and source evidence as a short system narrative. Use a table only for a concrete inventory. Use links and concrete paths where they are binding inputs. -->

**Routes.** [app.ts](../../../../../../apps/api/src/app.ts) mounts everything under `/v1`. The web modules (`apps/web/src/modules/*/api/*.api.ts`) call these same routes, so the API already is the dashboard's backend. The [matrix](#parity-matrix) below lists them.

**Auth.** [authenticate.ts](../../../../../../apps/api/src/modules/auth/middlewares/authenticate.ts) `requireOrganization` accepts a session or a bearer key. [auth.service.ts](../../../../../../apps/api/src/modules/auth/services/auth.service.ts) `principalFromApiKey` builds `{organizationId: key.referenceId, userId: null, apiKeyId, authMethod: "api_key"}`, so a key never has a role. Session-only routes: `/me`, `/organizations`, `/api-keys` CRUD and reveal, `/system/version`, `/cli/auth/approve`.

**CLI keys.** `login` runs a device flow. The user approves in the browser, and [cli-auth.service.ts](../../../../../../apps/api/src/modules/cli/services/cli-auth.service.ts) `approveCliAuth` calls `createApiKey(organizationId, userId, "CLI <device>")`. `userId` only authorizes the creation in better-auth. The `apikey` table (`references: "organization"`) has no user column, but it does have a `metadata` text column, which is currently unused.

**Role checks today.** [source-policy.service.ts](../../../../../../apps/api/src/modules/sources/services/source-policy.service.ts) (`stdio` needs an owner/admin session) and [organization.service.ts](../../../../../../apps/api/src/modules/organizations/services/organization.service.ts) (rename needs admin or owner, delete needs owner).

**CLI.** The commands are in [cli.constants.ts](../../../../../../apps/cli/src/constants/cli.constants.ts): setup, login, connect, migrate, push, pull, sync, `skills add`, `call`, status, doctor, open, import, logout. `--json` exists on setup, migrate, push, connect and doctor via `lib/json-output.ts`. The API client is `apps/cli/src/services/toolway-api.service.ts`.

**Redaction.** `GET /sources` and `GET /sources/:name` redact config secrets only for key callers; sessions see the full config ([sources.routes.ts](../../../../../../apps/api/src/modules/sources/routes/sources.routes.ts)). `PATCH /sources/:name` stores whatever config it's sent, with no placeholder handling.

## Non-Goals

<!-- Rule: Explain technical changes, migrations, or abstractions explicitly out of scope. Use short paragraphs organized by concern, plus a table only when rows need different reasons. -->

**Browser-only steps.** OAuth consent for a source (`sources login`) still happens in the browser; the CLI opens the URL and waits, as `login` does today.

**Visual views.** The memory graph, the overview charts and the activity sparkline aren't ported. The CLI prints the same data as tables or `--json`.

**New API features.** Commands wrap existing routes. When a command needs a route to behave differently, change the route in place (no versioned or parallel routes) rather than working around it in the CLI.

**An interactive TUI.** Commands are plain subcommands with flags and stdin; there's no full-screen mode.

## Tech Previews

<!-- Rule: Tech Previews are the technical counterpart to Visual Previews: make the end-state change immediately visualizable before the reader enters the R<n> ledger. Lead with:
1. A Change preview: 2-4 ordered logical slices (likely PR boundaries), each with what changes and why, a short architecture/ownership paragraph, known existing seams/files touched (mark new paths TBD; do not freeze new layouts here), and any open decision that bites on that slice.
2. A concrete happy-path and failure trace: one real request, job, or command walked end-to-end across boundaries (caller -> state/lock -> external call -> response/failure).
Add compact payload/schema/route snippets only where they disambiguate a boundary—do not stop at disembodied types. State which R<n> each preview supports and what remains illustrative or unfrozen. Never link Tech Previews to feasibility studies; keep evidence links in each requirement's Feasibility block. -->

### Change preview

Review order: **1. CLI key identity & secret-safe edits -> 2. Discovery & tool schema commands -> 3. Source commands -> 4. Memories, skills, catalog, context, keys, orgs**

#### 1. CLI key identity & secret-safe edits (supports R4, R7)

Bind keys created by `toolway login` (`approveCliAuth`) to their approving user via better-auth key metadata, resolving the user and organization membership role per request so CLI keys have full session-equivalent permissions (including `/api-keys`, `/organizations`, `/system/version`, `keys reveal`, `stdio`/script sources, and unredacted `GET /sources`). Keep agent keys from `connect` user-less. Simultaneously harden `PATCH /sources/:name` to preserve existing secrets when sent `••••••` or omitted in a partial config update.

| Existing seam or candidate area | Planned change |
| --- | --- |
| `apps/api/src/modules/cli/services/cli-auth.service.ts` | Store approving `userId` in CLI key metadata |
| `apps/api/src/modules/auth/services/auth.service.ts`, `authenticate.ts` | Resolve user + role for user-bound CLI keys across `requireOrganization`, `requireSession`, and `requireAccount` |
| `apps/api/src/modules/sources/routes/sources.routes.ts`, `source.service.ts` | Return unredacted config to user-bound CLI keys; merge partial updates and preserve existing secrets on `••••••` in `PATCH /sources/:name` |

#### 2. Discovery & tool schema commands (supports R1, R2, R3, R8)

Read-only commands: `tools search`, `tools list`, `tools get <source>.<tool>`, `sources list|get|tools`, and `activity`. These settle the shared output conventions (table plus `--json`) and complete the shell agent workflow (`search` -> `get` schema -> `call`). Tool listing also gets a reconnect cooldown so an errored source doesn't slow every search.

| Existing seam or candidate area | Planned change |
| --- | --- |
| `apps/cli/src/constants/cli.constants.ts` | New groups in help |
| `apps/cli/src/lib/json-output.ts`, `apps/cli/src/lib/format.ts` | Reused for `--json` and tables |
| `apps/api/src/modules/connectors/services/connection.service.ts` | `listLiveTools` skips errored sources inside the cooldown |
| New command files (paths TBD) | One per noun |

#### 3. Source commands (supports R4)

`sources add|edit|rm|test|login|account`, with config read from `--file` or stdin (accepting either a native source config object or a standard `mcpServers` JSON snippet). This slice is what E4 needs.

#### 4. Memories, skills, catalog, context, keys, orgs (supports R5, R6)

The remaining nouns over their existing routes, including `keys reveal` and `orgs` using the user-bound CLI key.

### End-to-end trace (supports R2, R3, R4, R7)

```text
$ toolway tools search "send email" --json
  -> GET /v1/tools?query=send+email -> returns matching tools

$ toolway tools get gmail.send_message --json
  -> GET /v1/tools/gmail.send_message -> prints description + inputSchema

$ toolway tools list --json --schemas > tools.json
  -> GET /v1/tools?schemas=true -> every tool with full description + inputSchema

$ toolway sources add linear --url https://mcp.linear.app/mcp
  -> POST /v1/sources/detect-auth (Bearer cli key) -> oauth
  -> POST /v1/sources {name: linear, config: {kind: mcp, url, auth: oauth}} -> 201
  -> prints "Added linear (mcp, needs sign-in: toolway sources login linear)"

$ toolway sources add --file mcp-servers.json
  -> parses {mcpServers: {...}} via POST /v1/sources/import -> adds each server

$ toolway sources add box --file box.json --json
  -> POST /v1/sources -> 400 INVALID_INPUT
  -> stdout {"error": {"code": "INVALID_INPUT", "message": "…"}}, exit 1

failure: an agent key attempts an owner-only action
  -> POST /v1/sources {kind: stdio} (Bearer agent key, userId: null) -> FORBIDDEN -> CLI exits 1 with the API's message
```

## Requirements

<!-- Highest requirement ID: R8 -->

### R1: Command shape
<a id="R1"></a>

**Requirement**

New commands follow `toolway <noun> <verb> [args] [flags]` with plural nouns and shared verbs (`list`, `get`, `add`, `edit`, `rm`), each mapping to its corresponding REST route. `rm` prompts for confirmation on a TTY unless `--yes` is passed. Existing top-level commands (`call`, `push`, `pull`, `import`, `skills add`, …) keep no compatibility aliases; any that clash with the scheme are renamed outright.

**Acceptance**

1. `toolway help` lists every command group.
2. Unknown verbs print the group's usage to stderr and exit with code 2.
3. Destructive `rm` verbs prompt on a TTY and proceed without prompting when `--yes` is passed or stdin is non-interactive.

**✅ Feasibility — verified**

No study — `apps/cli/src/index.ts` and `apps/cli/src/constants/cli.constants.ts` already dispatch top-level commands directly and can dispatch `<noun> <verb>` groups with one handler per noun.

### R2: Output: tables and `--json`
<a id="R2"></a>

**Requirement**

Every new command prints a human-readable table or summary by default. With `--json`, it prints the API's `data` payload as one JSON value on stdout and nothing else. Errors go to stderr; with `--json`, errors are printed as `{"error": {"code": ..., "message": ...}}` on stdout. Exit codes are `0` for success, `1` for API/runtime errors, and `2` for usage errors.

**Acceptance**

1. For every new command, `--json` stdout parses as valid JSON and matches the underlying route's response shape.
2. API errors exit with code `1` and surface the API's error code and message.
3. Invalid arguments or missing required flags exit with code `2`.

**✅ Feasibility — verified**

No study — `apps/cli/src/lib/json-output.ts` and `apps/cli/src/lib/format.ts` already exist and provide the shared formatting primitives.

### R3: Read-only discovery and tool schema inspection
<a id="R3"></a>

**Requirement**

Provide read-only discovery commands covering tool search, tool schema inspection, sources, and activity so agents and scripts can discover tools, inspect exact input schemas, and call them from the shell:

| Command | Route |
| --- | --- |
| `tools search <query>` / `tools list` `[--schemas]` | `GET /v1/tools?query=&schemas=` |
| `tools get <source>.<tool>` | `GET /v1/tools/:source.:tool` (new; full description + `inputSchema`) |
| `sources list` / `sources get <name>` | `GET /v1/sources`, `GET /v1/sources/:name` |
| `sources tools <name>` | `GET /v1/sources/:name/tools` |
| `activity [--source s] [--limit n]` | `GET /v1/activity/calls` |
| `activity summary` | `GET /v1/activity/summary` |

**Acceptance**

1. Against a seeded test server, each command returns the same data as its route in `--json` mode and renders cleanly in default mode.
2. `GET /v1/tools/:source.:tool` and `tools get <source>.<tool>` return the tool's full description and `inputSchema`; an unknown source or tool returns `TOOL_NOT_FOUND` (CLI exits `1`).
3. `GET /v1/tools?schemas=true` (and `--schemas`) returns full descriptions and `inputSchema` for every match regardless of count, so `toolway tools list --json --schemas > tools.json` dumps all schemas. Without it, the existing ≤10-match detail rule stays.

**✅ Feasibility — verified**

No study — `GET /v1/tools` (`activity.routes.ts` -> `search.service.ts`), `sources`, and `activity` routes exist. The single-tool route is a thin wrapper over `findTool` in `connection.service.ts`; `schemas` is one flag on `toolSearchSchema` that bypasses `SEARCH_DETAIL_LIMIT`.

### R4: Source management, secret-safe edits, and `mcpServers` JSON input
<a id="R4"></a>

**Requirement**

Provide full source lifecycle commands over the existing sources routes:

| Command | Route |
| --- | --- |
| `sources add <name> (--file f \| -)` | `POST /v1/sources` with `{name, config}` |
| `sources add (--file f \| -)` with `mcpServers` JSON | `POST /v1/sources/import` when input is a `{mcpServers: {...}}` config object |
| `sources add <name> --url <mcp-url>` | `POST /v1/sources/detect-auth` then `POST /v1/sources` |
| `sources edit <name> (--file f \| -)` | `PATCH /v1/sources/:name` (without a file, prints current config for piping) |
| `sources rm <name>` | `DELETE /v1/sources/:name` |
| `sources test <name>` | `POST /v1/sources/:name/test` |
| `sources login <name>` | `POST /v1/sources/:name/oauth`, open URL, poll until completion |
| `sources account <name> <new-name>` | `POST /v1/sources/:name/accounts` |

Secret handling on read and edit must be zero-friction for both user-bound CLI keys and redacted API keys:

1. User-bound CLI keys (`R7`) receive unredacted source configs from `GET /v1/sources` and `GET /v1/sources/:name`, matching dashboard sessions. Non-user keys continue receiving redacted (`••••••`) values.
2. `PATCH /v1/sources/:name` preserves existing stored secret entries (`headers`, `query`, `env`) whenever a secret field is sent as the redaction sentinel (`••••••`) or omitted in a partial config update.

**Acceptance**

1. Round-tripping `sources get x --json` -> editing a non-secret field -> `sources edit x --file ...` updates the edited field and preserves secrets, whether the caller sent unredacted values, `••••••` placeholders, or a partial config patch.
2. `sources add --file <mcpServers.json>` (or via stdin) imports servers from a standard `mcpServers` JSON snippet without requiring manual translation to internal config shape.
3. `sources add`, `edit`, `rm`, `test`, `login`, and `account` all work end-to-end with a user-bound CLI key, including `stdio` sources when `TOOLWAY_ENABLE_STDIO=true`.

**✅ Feasibility — verified**

No study — `apps/api/src/modules/sources/routes/sources.routes.ts`, `utils/redact-config.ts`, `services/source.service.ts`, and `packages/shared/src/importers/parse-client-config.ts` already own redaction, updates, and `mcpServers` parsing.

### R5: Memories, skills, catalog, and context
<a id="R5"></a>

**Requirement**

Provide thin CLI command groups over the existing memories, skills, catalog, and context routes:

| Command | Route |
| --- | --- |
| `memories list [--query q]` / `get <slug>` / `versions <slug>` | `GET /v1/memories`, `/:slug`, `/:slug/versions` |
| `memories add <slug> (--file f \| -)` / `edit` / `rm` | `POST`, `PATCH`, `DELETE /v1/memories` |
| `memories import <file>` | `POST /v1/memories/import` |
| `skills list` / `get <slug>` / `files <slug>` | `GET /v1/skills`, `/:slug`, `/:slug/files` |
| `skills edit <slug> --file` / `rm` | `PATCH`, `DELETE /v1/skills/:slug` |
| `skills install <github-url>` | `POST /v1/skills/github/discover` then `/github/install` |
| `catalog search [q]` / `catalog install <id>` | `GET /v1/catalog`, `POST /v1/catalog/install` |
| `context search <q>` / `context brief` | `GET /v1/context/search`, `/v1/context/brief` |

**Acceptance**

1. Each command against a seeded test server returns the same payload as its route under `--json` and exits `0` on success / `1` on API error.

**✅ Feasibility — verified**

No study — every route listed already accepts API-key auth under `requireOrganization`.

### R6: Keys and orgs
<a id="R6"></a>

**Requirement**

Provide CLI command groups for API keys and organizations, plus server version reporting in `doctor`:

| Command | Route |
| --- | --- |
| `keys list` / `keys add <name>` / `keys reveal <id>` / `keys rm <id>` | `GET`, `POST`, `GET /:id/reveal`, `DELETE /v1/api-keys` |
| `keys activity <id>` | `GET /v1/api-keys/:id/activity` |
| `orgs list` | `GET /v1/organizations` |
| `orgs add <name>` / `orgs rename <id> <name>` / `orgs rm <id>` | `POST`, `PATCH`, `DELETE /v1/organizations` |
| `orgs use <name>` | Runs `login` for that org (keys are per-org, so switching acquires a key for the target org) |
| `doctor` | Includes server version from `GET /v1/system/version` |

**Acceptance**

1. With an owner's user-bound CLI key, every `keys`, `orgs`, and `doctor` command matches the dashboard's result, including `keys reveal`.
2. With a member's user-bound CLI key or a user-less agent key, owner/admin-only verbs return the same authorization error as in the dashboard.

**✅ Feasibility — verified**

No study — all routes exist; enabling user-bound CLI keys in `R7` unblocks them directly.

### R7: User-bound CLI key identity
<a id="R7"></a>

**Requirement**

Keys issued through `toolway login` (`approveCliAuth`) are bound to the approving user's ID (stored in the better-auth `apikey.metadata` field) with no extra credential type or login step. On every request, bearer key authentication resolves the bound user and their current organization membership role from the database so demotion or removal takes effect immediately.

User-bound CLI keys carry full session-equivalent permissions across `requireOrganization`, `requireSession`, and `requireAccount` — including `/v1/me`, `/v1/organizations`, `/v1/api-keys` (including `reveal`), `/v1/system/version`, unredacted source reads, and owner/admin `stdio`/script source creation. Agent keys issued via `connect` / `issueAgentApiKey` remain user-less (`userId: null`, `role: null`) so agents do not inherit user/owner privileges.

**Acceptance**

1. Approving a `toolway login` request creates a key bound to the approving user; calling `/v1/me`, `/v1/organizations`, `/v1/api-keys`, `/v1/api-keys/:id/reveal`, `/v1/system/version`, and `POST /v1/sources` (`kind: stdio`) with that bearer key succeeds when the user's current role allows it.
2. Changing or removing the user's membership immediately changes or revokes access on the next request using that CLI key.
3. Agent keys (`userId: null`) are still rejected on session-only and owner/admin-only endpoints (`SESSION_REQUIRED` / `FORBIDDEN`).

**✅ Feasibility — verified**

No study — `apikey` already has a `metadata` column in better-auth, `approveCliAuth` already receives `userId`, and `principalFromApiKey` + `authenticate.ts` (`requireAccount`, `requireSession`, `requireOrganization`) + `source-policy.service.ts` are the only auth entry points to update.

### R8: Reconnect cooldown for errored sources
<a id="R8"></a>

**Requirement**

Tool search and listing (`GET /v1/tools`, MCP `search_tools`, `toolway tools search|list`) skip reconnecting a source in `error` status until a cooldown has passed since its last failure, then retry it automatically. Today every listing retries every errored source, so one dead source slows every search. Errored sources stay out of results during the cooldown. Explicit actions (`sources test`, edit, login, `call` on that source) still reconnect immediately.

**Acceptance**

1. With one errored source, repeated `GET /v1/tools` calls inside the cooldown make no connection attempt to it and return the healthy sources' tools.
2. After the cooldown passes, the next listing retries it; if it succeeds, its tools appear and its status becomes `ok`.
3. `sources test <name>` on an errored source reconnects immediately regardless of cooldown.

**✅ Feasibility — verified**

No study — `listLiveTools` in `connection.service.ts` is the one place that auto-reconnects for listing; `updateStatus` already stamps `updated_at` on each failure, so the cooldown needs no new storage.

## Supporting Material

### Parity matrix

<a id="parity-matrix"></a>

| Dashboard area | API route(s) | Key works today | CLI today | Target CLI (R) |
| --- | --- | --- | --- | --- |
| Search & schema | `GET /tools` (+ `schemas`), `GET /tools/:source.:tool` (new), `GET /sources/:name/tools` | yes | — | `tools search`, `tools list`, `tools get` (R3) |
| Connectors list/detail | `GET /sources`, `/:name`, `/:name/tools` | yes | `status` (partial) | `sources list/get/tools` (R3) |
| Add connector | `POST /sources`, `/detect-auth`, `/import` | yes, except `stdio` | `import` | `sources add` (+ `mcpServers` JSON) (R4, R7) |
| Edit/remove/test | `PATCH`, `DELETE`, `/test` | yes | — | `sources edit/rm/test` (R4) |
| Sign in / add account | `/:name/oauth`, `/:name/accounts` | yes | — | `sources login/account` (R4) |
| Call a tool | `/:name/tools/:tool/call` | yes | `call` | unchanged |
| Activity | `/activity/summary`, `/calls` | yes | — | `activity` (R3) |
| Memory | `/memories/*` | yes | `push`/`pull` (files) | `memories …` (R5) |
| Skills | `/skills/*` | yes | `skills add`, `push`/`pull` | `skills …` (R5) |
| Catalog | `/catalog`, `/install` | yes | — | `catalog …` (R5) |
| Context | `/context/*` | yes | — | `context …` (R5) |
| API keys | `/api-keys/*` | no (session) | — | `keys …` incl. `reveal` (R6, R7) |
| Organizations | `/organizations/*`, `/me` | no (session) | `login` picks one | `orgs …` (R6, R7) |
| Version | `/system/version` | no (session) | `doctor` (local) | `doctor` shows server version (R6, R7) |

Not planned: the memory graph view, the overview charts, and setup wizard screens (the CLI's `setup` already covers them).
