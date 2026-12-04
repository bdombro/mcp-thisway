<!-- Rule: This is a technical contract design spec. Define required capabilities, interfaces, invariants, compatibility, and observable failure behavior. Name existing files, entry points, or modules when they ground the change; leave new file layouts, repository structure, and task breakdown to architecture. -->
<!-- Rule: Keep this section order: Overview -> Current System -> Non-Goals -> Tech Previews -> Requirements -> Proposed Requirements (draft only) -> Suggested Requirements (draft only) -> Supporting Material -> Open Questions (draft only). Preserve these rule comments. -->

# D1: Toolway Rename and Runelay Brand Cleanup

## Overview

Rename the product from mcp-thisway to toolway, remove Runelay as product and
runtime infrastructure, and move OAuth to direct provider callbacks with an
optional connector `callbackPath`.

The work covers runtime, source, package, config, docs, install, service, visible
identity, hosted OAuth, and the Claude compatibility workaround. Direct OAuth
keeps the existing `/v1/oauth/callback` default and normal `PUBLIC_URL`; this is
not a redesign of unrelated URL patterns.

This epic intentionally changes pre-release names while preserving local state
through one migrator. It does not add permanent compatibility aliases, dual
readers, legacy routes, old env aliases, or old credential fallbacks. OAuth
callback cleanup is part of this design.

**Design Feasibility: ✅ verified**

## Current System

[runelay-deps.md](../../../../../../../runelay-deps.md) inventories the current
dependency graph. The hard runtime dependencies are:

- `auth.runelay.com` brokers Google and GitHub OAuth callbacks and injects their
  client secrets at token exchange and refresh.
- `auth.runelay.com/mcp/callback` relays remote MCP authorization responses when
  a direct redirect is rejected.
- `auth.runelay.com/mcp/client.json` hosts Client ID Metadata for the relay.
- `api.github.com/repos/runelay/runelay/releases/latest` supplies the dashboard
  update check.
- `runelay.com` supplies the broker homepage, client URI, logo, and inherited
  project links.

The broker also controls the local return path through encoded state. E1 removes
that branch and binds direct OAuth attempts to the exact callback URI used when
the flow starts.

Inherited local names remain in the database filename, KDF label, URL-hash HMAC
key, API key prefix, reserved activity source, browser storage keys, and importer
ignore rule. These do not call Runelay, but changing the KDF label changes the
AES key even when `.env` keeps the same `MCP_THISWAY_SECRET`. Changing the
database filename is only a file rename.

## Non-Goals

**Removing provider dependencies.** Google APIs, GitHub APIs, remote MCP
endpoints, OpenAPI endpoints, and connector token pages remain external products.
Only the Runelay-owned broker/relay layer is removed.

**Hosted OAuth replacement.** Delete `apps/oauth-broker`, `auth.runelay.com`
callback/token routing, client IDs owned by that service, relay retry, and CIMD
hosting. Google/GitHub use user-owned OAuth credentials or provider-native token
auth; remote MCP uses direct DCR/OAuth.

**URL and route cleanup.** Direct OAuth keeps the existing
`/v1/oauth/callback` default and `/callback` route. This epic adds
`callbackPath` and removes `claudeCompat`/port 3118; unrelated application URLs
do not move.

**Offline operation.** E1 does not bundle every font, icon, provider API, or
GitHub-hosted skill. It changes only product identity and unrelated brand traces.

**Protocol terminology is not brand.** The MCP protocol, MCP client/server
classes, MCP route, and remote MCP connector kind keep their established names.
Renaming those to Toolway would make the system less accurate.

**Unrelated infrastructure.** Version numbers, workflow structure, seed
behavior, and provider icons are not changed solely because this is a rename.
They are changed when a file, output, binary, service, path, env var, URL, or
visible label still names mcp-thisway or Runelay.

## Tech Previews

### Change preview

Review order: **1. Rename product and state -> 2. Migrate once -> 3. Remove
Runelay brand/runtime traces -> 4. Direct OAuth and callback path -> 5. Verify**

#### 1. Rename product and state

Rename product-owned identifiers across the whole repository:

| Current | Toolway target |
| --- | --- |
| CLI `mcp-thisway*` | `toolway*` |
| Packages `@mcp-thisway/*` | `@toolway/*` |
| Root package and display copy | `toolway` |
| Env namespace `MCP_THISWAY_*` | `TOOLWAY_*` |
| User config/data/home paths containing mcp-thisway | toolway paths |
| `runelay.db` | `toolway.db` |
| `runeley:sources:` and `runelay:sources:` KDF/HMAC labels | `toolway:sources:`-owned labels |
| Reserved source `runelay` | toolway-owned reserved source |
| New API key prefix `rnl_` | toolway-owned prefix |
| Browser `runelay-*` keys | `toolway-*` keys |
| `io.github.bdombro.mcp-thisway.server` | toolway-owned launchd label |
| Gateway/client user-agent and MCP client name | toolway |
| Docs, GitHub URLs, release/package metadata, screenshots | toolway identity |

Protocol names such as `mcp`, MCP server/client, `kind: "mcp"`, and `/v1/mcp`
remain unchanged.

#### 2. Migrate local state once

Before runtime uses the new identity, a disposable migrator reads the old
`MCP_THISWAY_SECRET` value and writes `TOOLWAY_SECRET` into the current `.env`
unchanged. It derives the old Runelay-labeled key and new toolway-labeled key,
preflights every encrypted row, and rewrites `sources.config`, `sources.oauth`,
`api_key_secrets.sealed`, and populated `cli_auth_requests.api_key` in one
transaction. It recomputes URL hashes from decrypted source configs and rewrites
the reserved activity source. The database files are renamed only after the
transaction commits. The migrator and old-key/env/path readers are then removed.

```text
backup runelay.db + WAL/SHM
  -> read old MCP_THISWAY_* values
  -> write equivalent TOOLWAY_* values
  -> open database with old Runelay-derived key
  -> validate every encrypted value decrypts
  -> BEGIN
     -> decrypt old blobs and re-encrypt with new toolway key
     -> recompute sources.url_hash
     -> rename internal reserved source values
     -> COMMIT
  -> close DB
  -> rename runelay.db* to toolway.db*
  -> rename/copy local CLI config from mcp-thisway path to toolway path
  -> browser starts once with storage-key copy/reset logic
  -> remove migrator and all old env/KDF/filename/path readers
```

#### 3. Remove Runelay brand and hosted runtime traces

Concrete removals and retargets:

| Area | E1 change |
| --- | --- |
| Release check | Change `runelay/runelay` to `bdombro/toolway`; keep the version endpoint, release UI, and fallback behavior |
| `runelay.com` links/assets | Remove or retarget homepage, docs, support, logo, favicon, broker metadata, and project links |
| Sponsorship | Retarget `https://github.com/sponsors/Andsu-dev`, CLI `sponsor` command/banner prompts, and `.github/FUNDING.yml` to `bdombro` |
| Legal and maintainer identity | Replace Runelay copyright, maintainer names, contribution wording, conduct/security contacts, and issue-template destinations with toolway-owned values while retaining the MIT terms |
| Documentation | Rewrite Runelay product, install, upgrade, OAuth, and API examples for direct provider OAuth and callback paths |
| Seed and test fixtures | Replace Runelay user names/emails, URL fixtures, API key examples, local storage names, and expected release URLs; preserve provider endpoint fixtures |
| Package/release metadata | Retarget repository/package/release links and artifacts to Toolway; keep unrelated workflow mechanics and versioning |
| Screenshots and visible UI | Regenerate only where captured branding, key prefixes, names, or links still show mcp-thisway/Runelay |

There is no hosted-auth exception. `auth.runelay.com`, broker token/callback
paths, broker client IDs, CIMD metadata, relay fallback, `apps/oauth-broker`, and
its deployment config are removed.

#### 4. Direct OAuth and callback paths

Catalog connectors and custom MCP sources use direct OAuth. `callbackPath?:`
replaces `claudeCompat`; an omitted value means `/v1/oauth/callback`. The normal
server origin supplies scheme/host/port, the 3118 listener is removed, and
`/callback` remains reachable for providers already configured to it.

The callback handler validates a configured path and uses the exact redirect URI
stored with the pending OAuth attempt. A configuration edit cannot silently
change the URI used for an in-flight authorization-code exchange.

#### 5. Verify direct OAuth

Targeted tests cover direct Google, GitHub, MCP DCR, custom callback paths,
provider rejection, pending-state mismatch, schema validation, and the absence
of broker/relay calls.

### End-to-end traces

```text
Remote MCP connector after cleanup:
  connector config
    -> MCP OAuth discovery
    -> direct registration/authorization
    -> provider redirects to PUBLIC_URL + effective callbackPath
    -> gateway exchanges the code directly with provider
    -> tools become available

Toolway runtime identity:
  $ toolway connect
    -> toolway config and data paths
    -> TOOLWAY_* env
    -> toolway.db using the migrated toolway KDF
    -> direct OAuth uses PUBLIC_URL/v1/oauth/callback
```

```text
Google connector:
  user-owned Google OAuth client
    -> authorization request goes to accounts.google.com
    -> callback returns to PUBLIC_URL + callbackPath
    -> token exchange goes directly to Google
    -> REST tools use Google APIs directly

Custom callback path:
  config.callbackPath = /oauth2/callback
    -> preview PUBLIC_URL/oauth2/callback
    -> authorization and registration use that exact URI
    -> pending attempt stores the same URI
    -> code exchange reuses the saved URI
```

## Requirements

<!-- Highest requirement ID: R20 -->

### R1: One-shot data-preserving toolway migration
<a id="R1"></a>

**Requirement**

E1 includes an explicitly invoked, disposable migrator that preserves this
machine's existing database and encrypted values while replacing Runelay and
mcp-thisway local identity with toolway. It reads the old `.env`
`MCP_THISWAY_*` values, writes equivalent `TOOLWAY_*` values, reads the old
`runeley:sources:` KDF values, writes the new `toolway:sources:` values,
recomputes URL hashes, renames the database, and removes old internal values.

The migration is all-or-nothing for the database rewrite: copy/backup first,
preflight every encrypted row, commit all database mutations in one SQLite
transaction, then rename the closed database files. It must stop without
changing the original database if preflight or the transaction fails. Runtime
does not retain an old-key fallback, legacy filename reader, or permanent
compatibility branch after migration.

**Acceptance**

1. A copy of a database using the current `runelay.db` filename and old KDF
   label opens after migration as `toolway.db`.
2. Existing source config, OAuth state, revealable API-key copies, and populated
   pending CLI auth keys round-trip without data loss.
3. Every source `url_hash` is recomputed and matches the new hash key.
4. Reserved activity rows no longer use `runelay`.
5. A failed preflight or transaction leaves the original database readable.
6. Production source contains no old KDF constant, legacy filename/path, or
   `MCP_THISWAY_*` env fallback.
7. Existing `rnl_` API keys remain valid; only newly issued keys use the new
   prefix.
8. Current `.env` values move from `MCP_THISWAY_*` to `TOOLWAY_*` without
   changing their values.
9. Existing CLI config and browser state either migrate to toolway-owned paths and
   keys or are explicitly reset by the one-shot migrator; runtime does not keep
   permanent readers for the old locations.
10. The installed binary/service are refreshed once so the current machine starts
    `toolway` rather than `mcp-thisway`.
11. The migration runs through an explicit one-time command, not at startup.

**✅ Feasibility — verified**

No study — encrypted data writes are centralized in `sources`, `api_key_secrets`,
and pending CLI auth request storage; the old and new key derivations can be
implemented in one disposable migration transaction.

### R2: Full product rename to toolway
<a id="R2"></a>

**Requirement**

The user-visible and executable product name is toolway. Rename the root and
workspace packages, `@mcp-thisway/*` imports, `mcp-thisway*` commands/binaries,
`MCP_THISWAY_*` environment variables, config/data paths, service and package
metadata, API/CLI/client identity strings, UI copy, docs, tests, screenshots,
GitHub repository/release links, and local storage namespace. Runtime has no
compatibility alias or fallback for the old mcp-thisway name.

The one exception is terminology that names the actual Model Context Protocol:
`mcp` transport names, `kind: "mcp"`, `/v1/mcp`, MCP SDK classes, and prose that
means the protocol remain unchanged.

**Acceptance**

1. The CLI executes as `toolway`; package imports and workspace names use toolway.
2. Runtime configuration exposes only `TOOLWAY_*` names.
3. The service, default DB/config paths, and KDF/HMAC labels are toolway-owned.
4. Dashboard, terminal, docs, tests, screenshots, release metadata, and GitHub
   references display toolway rather than mcp-thisway or Runelay.
5. A post-rename product search has no old product-owned name, excluding the
   active migration script/plan evidence.
6. `MCP`, `mcp`, and `/v1/mcp` remain where they describe protocol behavior.
7. The repository/package/release identity is toolway, including any GitHub
   repository rename needed to make project links resolve under that name.
8. Newly issued API keys use the `tw_` prefix; existing `rnl_` keys continue to
   validate.

**✅ Feasibility — verified**

No study — this is a bounded repository-wide identifier/configuration rename
with a one-shot local-state migration; existing symbol refactoring, package
rename tooling, typecheck, and search can verify completeness.

### R3: Retarget the release check to Toolway
<a id="R3"></a>

**Requirement**

Keep the existing version endpoint and update UI, changing its latest-release
source from `runelay/runelay` to `bdombro/toolway`. Release test fixtures and
links use Toolway releases. The check is a toolway-owned feature, not an
upstream Runelay dependency.

**Acceptance**

1. `LATEST_RELEASE_URL` targets the GitHub releases API for
   `bdombro/toolway`.
2. Version service tests use `bdombro/toolway` release fixtures and URLs.
3. The dashboard displays Toolway update results with no Runelay repository URL.
4. A Toolway release check works after the repository rename; an unreachable
   GitHub API still degrades to no update information.

**✅ Feasibility — verified**

No study — the GitHub repository is now `bdombro/toolway`, the release workflow
already creates versioned releases, and the current version service only
hardcodes the repository URL.

### R4: Remove non-auth `runelay.com` links
<a id="R4"></a>

**Requirement**

Remove or retarget visible `runelay.com` links and hosted assets that identify the
old product, including the broker homepage and client/logo metadata removed with
the OAuth worker.

**Acceptance**

Product UI and docs contain no `runelay.com` link. Removed broker metadata no
longer advertises Runelay client URIs or logos, while actual third-party provider
URLs remain unchanged.

**✅ Feasibility — verified**

No study — the linked inventory identifies every current `runelay.com` call site.

### R5: Retarget sponsorship to bdombro
<a id="R5"></a>

**Requirement**

Replace `Andsu-dev` sponsorship identity with `bdombro` in
`https://github.com/sponsors/bdombro`, CLI sponsor/banner prompts, and
`.github/FUNDING.yml`.

**Acceptance**

The CLI opens the `bdombro` Sponsors URL, the funding file names `bdombro`, and
no active sponsorship prompt names `Andsu-dev`.

**✅ Feasibility — verified**

No study — GitHub Sponsors is treated as the intended destination once enabled,
and the existing CLI/funding surfaces already support a replacement URL/owner.

### R6: Replace reporting and upstream identity
<a id="R6"></a>

**Requirement**

Replace Runelay-owned copyright, maintainer, contribution, conduct, support,
security, issue-template, and attribution text with Toolway identity while
retaining valid MIT license terms. Private vulnerability reports point to
`https://github.com/bdombro/toolway/security/advisories/new`; remove the
`@andersonbrdev` X contact.

**Acceptance**

`SECURITY.md`, `CODE_OF_CONDUCT.md`, and issue-template contact links target the
Toolway repository; the X contact and Runelay maintainer/reporting URLs are gone.

**✅ Feasibility — verified**

No study — the private-advisory route follows the renamed repository's standard
GitHub security URL.

### R7: Clean Runelay-specific docs and fixtures
<a id="R7"></a>

**Requirement**

Rewrite Runelay-specific product docs, examples, seed fixtures, API-key examples,
tests, and generated screenshot fixtures. Preserve provider endpoints and
protocol terminology.

**Acceptance**

Runelay-specific file searches match only intentional migration/history text.
The docs explain Toolway direct OAuth and current credentials/paths; tests use
Toolway-owned fixtures.

**✅ Feasibility — verified**

No study — the exhaustive inventory provides the bounded file list and the
rename can be verified by targeted search and existing tests.

### R8: Remove hosted OAuth broker, relay, and CIMD
<a id="R8"></a>

**Requirement**

Delete `apps/oauth-broker`, `auth.runelay.com` callbacks/token routes, Runelay
client IDs, token interception, relay retry, CIMD hosting, persisted broker
metadata, and Worker deployment.

**Acceptance**

No runtime path calls `auth.runelay.com`; `apps/oauth-broker` and broker env
state are absent; direct OAuth remains available for providers that support it.

**✅ Feasibility — verified**

No study — all broker entry points and call sites are identified in the
dependency audit and direct OAuth/custom-client paths already exist.

### R9: Replace Claude compatibility with callback path
<a id="R9"></a>

**Requirement**

Replace `claudeCompat` in source schema, drafts, forms, and OAuth provider code
with optional `callbackPath`. Omission means `/v1/oauth/callback`.

**Acceptance**

API/config/forms accept `callbackPath`, reject `claudeCompat`, display the
effective redirect URL, and use no Claude-specific boolean or copy.

**✅ Feasibility — verified**

No study — the toggle currently controls only redirect URL selection and UI
preview and has a direct replacement field.

### R10: Catalog OAuth uses direct provider callbacks
<a id="R10"></a>

**Requirement**

GitHub and Google catalog connectors use user-owned OAuth clients and direct
token exchange. Remote MCP entries use direct DCR/OAuth with no relay or hosted
CIMD fallback. No installed catalog connector requires migration.

**Acceptance**

Catalog install data has no broker metadata. Google/GitHub use local direct
callback URLs, and OAuth MCP authorization never retries through Runelay.

**✅ Feasibility — verified**

No study — the direct custom-client branches already exist for Google/GitHub,
and no installed catalog connector requires migration or live provider smoke
testing in this plan.

### R11: OAuth uses one normal server origin
<a id="R11"></a>

**Requirement**

OAuth uses `PUBLIC_URL` and the normal server port. Remove the 3118 listener,
cross-port redirect logic, and compatibility constants/messages.

**Acceptance**

One `Bun.serve` listener remains; callback URLs never use port 3118; direct OAuth
completes through the normal origin.

**✅ Feasibility — verified**

No study — the extra listener exists only for `claudeCompat` and the callback
route is already mounted on the normal app.

### R12: Preserve unrelated URL patterns
<a id="R12"></a>

**Requirement**

Keep `/v1/oauth/callback` as the direct default and continue accepting
`/callback`. Do not move unrelated API, MCP, dashboard, Better Auth, CLI,
health, signed-file, or static routes.

**Acceptance**

Existing non-OAuth URLs and `/v1/mcp` continue to work unchanged; only OAuth
redirect selection and the extra 3118 origin change.

**✅ Feasibility — verified**

No study — the change is bounded to OAuth constants/provider/routes.

### R13: Validate callback paths
<a id="R13"></a>

**Requirement**

`callbackPath` accepts only an absolute local pathname without scheme, host,
credentials, query, fragment, traversal, encoded separator tricks, or collisions
with protected API/auth/dashboard/static routes.

**Acceptance**

Valid `/callback` and `/oauth2/callback` values work. Full URLs, relative paths,
query strings, traversal, encoded authority tricks, `/v1/sources`, and
dashboard collisions return field-specific `INVALID_INPUT`.

**✅ Feasibility — verified**

- [F1/O1](feasibility/F1__oauth_callback_dispatch.md#O1) — Configured callback paths beat the SPA while protected routes still win: proved

**How it satisfies**

[F1/O1](feasibility/F1__oauth_callback_dispatch.md#O1) proves the dynamic
dispatcher can handle a stored exact callback path, reject a path mismatch, fall
through unknown state, and preserve protected `/v1/*` route precedence.

### R14: Bind redirect URI to the OAuth attempt
<a id="R14"></a>

**Requirement**

Generate an opaque random attempt ID as OAuth `state`. Before opening the
provider, store that ID with source identity, PKCE verifier, exact redirect URI,
and creation timestamp. Callback exchange loads the attempt by ID and uses the
saved URI.

**Acceptance**

Editing connector config during an in-flight flow cannot change the code
exchange URI. One connector callback cannot complete another connector's pending
flow; stale and missing attempts fail without consuming tokens.
The attempt is single-use and deleted after success or terminal failure.

**✅ Feasibility — verified**

No study — OAuth state and verifier are already persisted together conceptually;
the change adds the exact redirect URI and unique attempt identity.

### R15: Clear obsolete OAuth state
<a id="R15"></a>

**Requirement**

During the one-time cleanup, invalidate broker registrations, relay state,
Claude compatibility state, tokens, and pending verifiers that cannot be used
by the direct callback model. No compatibility reader remains.

**Acceptance**

Affected sources become `needs_auth` with a clear sign-in message. Custom
provider client credentials that remain valid are retained when storage permits.

**✅ Feasibility — verified**

No study — the app already clears OAuth state on explicit source/client changes,
and pre-release state invalidation is accepted.

### R16: Preserve distinct OAuth failures
<a id="R16"></a>

**Requirement**

Invalid local callback configuration, provider redirect rejection, unknown
client, missing/stale state, and token exchange errors remain distinct.

**Acceptance**

Schema errors are field-specific `INVALID_INPUT`; provider errors identify the
rejected callback/client condition; stale or mismatched state cannot consume
tokens; failures explain the direct remediation.

**✅ Feasibility — verified**

No study — the existing OAuth Result/error surfaces already distinguish API
validation and provider exchange failures.

### R17: Self-host dashboard web assets
<a id="R17"></a>

**Requirement**

Bundle the connector icon assets and Inter font with the dashboard instead of
requesting Simple Icons and Google Fonts at runtime.

**Acceptance**

Dashboard loads make no request to `cdn.simpleicons.org` or
`fonts.googleapis.com`; icon fallback and typography preserve the current UI.

**✅ Feasibility — verified**

No study — existing local `/logos` assets establish the pattern, and the web
build can bundle the remaining icons/font files.

### R18: Delete completed dependency audit
<a id="R18"></a>

**Requirement**

After the rename/OAuth search and migration verification pass, delete
`runelay-deps.md`.

**Acceptance**

The completed repository no longer carries the temporary dependency audit;
verified migration evidence remains in implementation tests and release notes.

**✅ Feasibility — verified**

No study — the report is a one-time planning artifact, not a runtime dependency.

### R19: Share callback URL capability
<a id="R19"></a>

**Requirement**

Use one shared callback URL formatting and validation contract in the server and
web form so preview and actual provider redirect cannot drift.

**Acceptance**

The same validated function/schema produces the server redirect URI and web
preview; server tests and form tests cover identical valid/invalid paths.

**✅ Feasibility — verified**

No study — source config already crosses the shared package boundary and the
web/server can consume one path helper without a new service abstraction.

### R20: Place callback path beside OAuth client settings
<a id="R20"></a>

**Requirement**

Place Callback Path inside “Use my own OAuth client” and show
`<PUBLIC_URL><effectivePath>` immediately below it.

**Acceptance**

The field is visible only in the OAuth-client section, updates its preview as
the path changes, and remains hidden/neutral for unrelated source kinds.

**✅ Feasibility — verified**

No study — this is an extension of the existing OAuth client field group.

Status key: ⬜ open · 🛑 blocked · ✅ verified

## Supporting Material

### Feature impact

| Feature | E1 impact |
| --- | --- |
| Product/CLI/packages | `toolway`, `toolway*` binaries, and `@toolway/*` replace mcp-thisway names |
| Environment and local paths | `TOOLWAY_*`, toolway config paths, and toolway database/KDF/browser keys |
| Hosted OAuth broker/relay | Removed with `apps/oauth-broker`; no `auth.runelay.com` calls remain |
| Custom remote MCP | Direct DCR/OAuth and custom clients remain; relay retry is removed |
| Catalog definitions/connectors | Broker metadata removed; no installed catalog state is migrated or smoke-tested |
| OpenAPI connectors | Behavior unchanged |
| stdio connectors | Behavior unchanged |
| Script connectors (E4) | Behavior unaffected; plan may inherit cleaned identity |
| Skill install from GitHub/skills.sh | GitHub network dependency remains |
| Better Auth GitHub login | User-owned dashboard OAuth remains; connector broker is removed |
| Simple Icons and Google Fonts | Self-hosted with the Toolway web build |
| Drive signed download links | Remain local and `PUBLIC_URL`-based |
| CLI/device auth | Remains; upstream URLs/branding are cleaned |
| Version check | Continues; checks `bdombro/toolway` releases after the repository rename |
| Packaging, CI, local install, release workflow | Renamed where they expose old product identity |
| OAuth broker deployment | Deleted with `apps/oauth-broker` |

### OAuth route comparison

| Concern | Current | E1 result |
| --- | --- | --- |
| Default direct path | `/v1/oauth/callback` | `/v1/oauth/callback` |
| Claude-style path | `http://localhost:3118/callback` | `/callback` on normal `PUBLIC_URL` |
| Extra listener | port 3118 | none |
| Custom path | `claudeCompat` boolean | optional `callbackPath` |
| Google/GitHub callback | `auth.runelay.com` | direct `PUBLIC_URL` callback with user-owned client |
| MCP relay fallback | `auth.runelay.com/mcp/callback` | none |
| CIMD host | `auth.runelay.com/mcp/client.json` | none |
| Redirect source during exchange | reconstructed from config | exact URI saved with pending attempt |

### Callback path validation matrix

| Value | Result |
| --- | --- |
| omitted, empty | `/v1/oauth/callback` |
| `/callback` | valid |
| `/oauth2/callback` | valid if not a reserved route |
| `oauth2/callback` | invalid: must start with `/` |
| `https://example.com/callback` | invalid: not a local path |
| `/callback?next=...` | invalid: query is not part of the path |
| `/a/../callback` | invalid: traversal |
| `/%2f%2fevil.example/callback` | invalid: encoded authority/separator ambiguity |
| `/v1/sources` | invalid: reserved API collision |
| `/connectors` | invalid: dashboard collision |

### OAuth files folded into E1

- `apps/api/src/index.ts`
- `apps/api/src/app.ts`
- `apps/api/src/modules/oauth/constants/oauth.constants.ts`
- `apps/api/src/modules/oauth/providers/oauth-client.provider.ts`
- `apps/api/src/modules/oauth/services/oauth.service.ts`
- `apps/api/src/modules/oauth/routes/oauth.routes.ts`
- `apps/api/src/modules/oauth/utils/oauth-broker.ts`
- `apps/api/src/modules/catalog/constants/catalog.constants.ts`
- `apps/api/src/modules/catalog/services/catalog.service.ts`
- `apps/api/src/modules/google/services/google-auth.service.ts`
- `apps/api/src/modules/sources/services/source.service.ts`
- `packages/shared/src/sources/source.schema.ts`
- `apps/web/src/modules/sources/schemas/source-draft.schema.ts`
- `apps/web/src/modules/sources/utils/source-draft.ts`
- `apps/web/src/modules/sources/components/oauth-client-fields.tsx`
- `apps/web/src/modules/sources/constants/source.constants.ts`
- `apps/web/src/modules/sources/i18n.ts`
- `apps/oauth-broker/`
- OAuth catalog, Google, MCP, route, schema, and form tests

### Exhaustive Runelay-specific impact inventory

This inventory excludes files whose only old name is mcp-thisway or
`MCP_THISWAY_*`. Those belong to R2's repository-wide product rename but do not
indicate Runelay coupling. The inventory includes 53 current text/config files
with `runelay`, `runeley`, `Andsu-dev`, or `rnl_` matches, plus the 8 README
screenshots already refreshed in commit `083c53b`.

Status key:

- **update** — remove/retarget the Runelay-specific identity in E1
- **mixed** — multiple independent Runelay-owned surfaces are updated in one file
- **remove** — delete the file/workspace with hosted OAuth infrastructure
- **already cleaned** — verified in the current checkout/recent commits; no
  Runelay cleanup remains there

#### Root, legal, and project metadata

| File | Current Runelay impact | Status/action |
| --- | --- | --- |
| `CHANGELOG.md` | Upstream release history, old CLI/env names, Runelay broker/product URLs | Update current mcp-toolway entries and audit historical entries; keep only intentional historical attribution |
| `CODE_OF_CONDUCT.md` | Runelay upstream report/maintainer contact | Update |
| `CONTRIBUTING.md` | “Thanks for helping with runelay” copy | Update |
| `LICENSE` | Runelay contributor copyright | Retain MIT terms; replace or clarify toolway copyright/required upstream attribution |
| `README.md` | `runelay.db`, `RUNELAY_*` migration, `rnl_`, upstream fork credit | Mixed; `083c53b` already replaced the old banner, but current Runelay text still needs review |
| `ROADMAP.md` | Runelay `v0.6.12` fork baseline | Update/retain only explicit origin history |
| `SECURITY.md` | `runelay/runelay` security URL | Update to toolway repository |
| `bun.lock` | Root workspace name `runeley` | Update via package rename/install |
| `.github/FUNDING.yml` | `github: Andsu-dev` | Update to `github: bdombro` |

#### API identity, storage, auth, and fixtures

| File | Current Runelay impact | Status/action |
| --- | --- | --- |
| `apps/api/src/__tests__/app.test.ts` | Asserts `rnl_` prefix | Update with new prefix |
| `apps/api/src/config/env.schema.ts` | Default `https://auth.runelay.com` and broker client IDs | Update: remove hosted broker config |
| `apps/api/src/db/constants.ts` | `runelay.db`, legacy `runeley.db` | Update; one-shot R1 migrates then removes legacy fallback |
| `apps/api/src/modules/activity/constants/activity.constants.ts` | Reserved source `runelay` | Update internal source name |
| `apps/api/src/modules/activity/repositories/activity.repository.ts` | SQL groups reserved `runelay` source | Update and migrate stored activity rows |
| `apps/api/src/modules/api-keys/__tests__/agent-keys.test.ts` | `rnl_` assertions | Update |
| `apps/api/src/modules/api-keys/__tests__/api-keys.test.ts` | `rnl_` assertions | Update |
| `apps/api/src/modules/auth/__tests__/auth.test.ts` | `rnl_` bearer fixtures | Update |
| `apps/api/src/modules/auth/constants/auth.constants.ts` | `API_KEY_PREFIX = "rnl_"` | Update |
| `apps/api/src/modules/cli/__tests__/cli.routes.test.ts` | `rnl_` issued-key fixture | Update |
| `apps/api/src/modules/gateway/mcp/gateway.server.ts` | Tracks meta-tools under reserved `runelay` source | Update |
| `apps/api/src/modules/seed/constants/seed.constants.ts` | `me@runelay.local` | Update |
| `apps/api/src/modules/skills/__tests__/github-skill.test.ts` | `.runelay` ignored-dotfile fixture | Update fixture |
| `apps/api/src/modules/sources/utils/url-hash.ts` | HMAC label `runelay:sources:url-hash` | Update; R1 recomputes hashes |
| `apps/api/src/modules/system/__tests__/system.routes.test.ts` | `runelay/runelay` release fixtures | Update to `bdombro/toolway` |
| `apps/api/src/modules/system/constants/system.constants.ts` | `runelay/runelay` latest-release URL | Update to `bdombro/toolway` under R3 |
| `apps/api/src/scripts/screenshot-fixtures.ts` | Visible `rnl_` key examples | Update |
| `apps/api/src/scripts/screenshot.ts` | `rnl_` assertions and Runelay localStorage keys | Update |
| `apps/api/src/shared/crypto.ts` | AES KDF label `runeley:sources:` | Update after R1 re-encrypts data |

#### CLI and package fixtures

| File | Current Runelay impact | Status/action |
| --- | --- | --- |
| `apps/cli/src/commands/__tests__/call.command.test.ts` | `rnl_` bearer fixture | Update |
| `apps/cli/src/constants/cli.constants.ts` | `Andsu-dev` sponsor URL and inherited name constants | Retarget sponsor to `bdombro`; rename product constants under R2 |
| `apps/cli/src/lib/__tests__/format.test.ts` | `rnl_` masking fixture | Update |
| `apps/cli/src/services/__tests__/agent-onboarding.test.ts` | `rnl_` config/key fixtures | Update |
| `apps/cli/src/services/__tests__/mcp-registration.test.ts` | `rnl_` registration fixtures | Update |
| `apps/cli/src/services/__tests__/skill-materializer.test.ts` | `rnl_` connection fixture | Update |

#### Hosted OAuth broker and relay

| File | Current Runelay impact | Status/action |
| --- | --- | --- |
| `apps/oauth-broker/README.md` | Runelay broker operating docs | Remove with `apps/oauth-broker` |
| `apps/oauth-broker/src/__tests__/broker.test.ts` | Runelay broker fixtures/assertions | Remove; direct OAuth tests move to the API |
| `apps/oauth-broker/src/broker.ts` | Runelay hosted broker behavior | Remove with `apps/oauth-broker` |
| `apps/oauth-broker/wrangler.jsonc` | Worker name and `auth.runelay.com` route | Remove with `apps/oauth-broker` |

#### Web state and display

| File | Current Runelay impact | Status/action |
| --- | --- | --- |
| `apps/web/index.html` | Reads `runelay-theme` before React boot | Update and migrate browser key |
| `apps/web/src/components/layout/app-shell.tsx` | `runelay-panel-collapsed` | Update and migrate/reset key |
| `apps/web/src/components/layout/panel-section.tsx` | `runelay-panel-section:*` | Update and migrate/reset key |
| `apps/web/src/lib/hidden-names.ts` | `runelay-hide-names` | Update and migrate/reset key |
| `apps/web/src/lib/i18n/locale.ts` | `runelay-locale` | Update and migrate/reset key |
| `apps/web/src/lib/sound.ts` | `runelay-sound` | Update and migrate/reset key |
| `apps/web/src/lib/theme.ts` | `runelay-theme` | Update and migrate/reset key |
| `apps/web/src/modules/onboarding/components/getting-started-card.tsx` | `runelay-onboarding-dismissed:*` | Update and migrate/reset key |
| `apps/web/src/modules/setup/components/setup-celebration-dialog.tsx` | `runelay-setup-celebrated:*` | Update and migrate/reset key |
| `apps/web/src/modules/setup/stores/setup-marks.store.ts` | `runelay-setup:*` | Update and migrate/reset key |

#### Docs and shared import logic

| File | Current Runelay impact | Status/action |
| --- | --- | --- |
| `docs/features/access.md` | `rnl_` bearer-key documentation | Update |
| `docs/features/activity.md` | Reserved `runelay` source/category | Update |
| `docs/features/configuration.md` | `runelay.db` and broker default | Update DB/env docs and remove broker config |
| `docs/features/connectors.md` | Hosted relay `auth.runelay.com` explanation | Rewrite for direct OAuth and `callbackPath` |
| `docs/features/mcp-gateway.md` | `rnl_` endpoint example | Update |
| `packages/shared/src/importers/parse-client-config.ts` | Ignores entries matching `runelay` | Update importer rule to toolway |

#### Visual assets and recent cleanup evidence

Commit `083c53b` (`readme`, 2026-12-01) already refreshed the 8 README
screenshots and replaced the README banner:

| Asset | Status |
| --- | --- |
| `docs/images/dark-overview.webp` | Already cleaned for the recent mcp-thisway dashboard; regenerate only for the later toolway visual rename if needed |
| `docs/images/light-overview.webp` | Already cleaned for the recent mcp-thisway dashboard; regenerate only for the later toolway visual rename if needed |
| `docs/images/features/catalog.webp` | Already cleaned |
| `docs/images/features/keys.webp` | Already cleaned; will need the new key prefix during the toolway rename screenshot pass |
| `docs/images/features/memory.webp` | Already cleaned |
| `docs/images/features/setup.webp` | Already cleaned |
| `docs/images/features/skills.webp` | Already cleaned |
| `docs/images/features/usage.webp` | Already cleaned |
| `docs/images/banner-dark.svg` | No longer referenced by README after `083c53b`; remove or regenerate as toolway asset |
| `docs/images/banner-light.svg` | No longer referenced by README after `083c53b`; remove or regenerate as toolway asset |
| `docs/images/logo.svg` | Verify toolway usage before removal/replacement; not a current Runelay text match |

The former `.github/assets/*` copies were deleted/moved to `docs/images/` in
`ca75ca9`; they do not need a second cleanup.

### Reference inventory

The implementation uses [runelay-deps.md](../../../../../../../runelay-deps.md)
as the bounded audit source, then closes the task with searches for:

```text
runelay
runeley
auth.runelay.com
runelay.com
Andsu-dev
Ov23liw340PORVAxgqkO
runelay-oauth-broker
mcp-thisway
MCP_THISWAY
@mcp-thisway
```

Planning and audit artifacts are excluded from runtime/product searches while
the epic is active. There is no hosted-auth exception: `auth.runelay.com` and
broker code must be absent from production. R18 deletes the audit after
verification.

