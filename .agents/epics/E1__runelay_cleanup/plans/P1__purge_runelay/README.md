# P1: Rename to toolway and purge Runelay

Epic: [E1 Toolway rename and Runelay cleanup](../../README.md)

Rename the full product surface from mcp-thisway to toolway while removing
Runelay runtime dependencies, hosted OAuth infrastructure, brand traces, and
legacy local identifiers.

Status: design (accepted requirements, open decisions)

## Scope

1. Remove hosted OAuth:
   - Delete `apps/oauth-broker`.
   - Remove broker env vars, callbacks, client IDs, token relay, relay retry, CIMD, persisted broker metadata, and broker deployment.
   - Move catalog and custom connector OAuth to direct provider callbacks.
2. Replace Claude compatibility with `callbackPath`:
   - Keep `${PUBLIC_URL}/v1/oauth/callback` as the direct default.
   - Support a validated optional callback path per connector.
   - Remove the 3118 listener and cross-port redirect logic.
   - Bind pending OAuth exchange to the exact redirect URI used at login start.
3. Retarget and clean Runelay references:
   - Retarget the GitHub release/version check to `bdombro/toolway`.
   - Remove unrelated `runelay.com` links and retarget inherited sponsorship to `bdombro`.
   - Change legal, support, issue, and maintainer references only where they still point to Runelay.
4. Complete the product rename:
   - Rename root/workspace packages, CLI command and binaries, paths, service identity, user-agent/client identity, env vars, UI copy, docs, and GitHub/release references from mcp-thisway to toolway.
   - Rename `MCP_THISWAY_*` to `TOOLWAY_*`; no permanent old-env aliases.
   - Rename the database to `toolway.db`, the KDF/HMAC labels to toolway-owned values, browser storage keys to `toolway-*`, and default user config/data paths to toolway-owned paths.
   - Preserve actual `MCP` names in protocol, endpoint, and transport concepts.
5. Update deployment and release identity:
   - Update release, packaging, install, launchd, and screenshots wherever they still expose mcp-thisway or Runelay identity.
6. Add one one-shot migrator and remove old names:
   - Migrate the `.env`, CLI config, current database filename, encrypted values, URL hashes, reserved source name, API key prefix state, importer filter state, and browser storage keys.
   - Preserve encrypted values by decrypting with the old Runelay-derived key and re-encrypting with the new toolway key in one transaction.
   - Keep no permanent old-key reader; retire the migrator after the move.
7. Rewrite docs around toolway, direct OAuth, BYO provider credentials, and callback paths.

## Preview: user-visible impact

No catalog connectors are installed on this machine. Hosted OAuth code and
metadata are removed without provider-by-provider login migration.

### Other features

| Feature | Impact |
| --- | --- |
| Product and CLI name | `toolway` command, package/workspace names, help, banners, and agent integrations replace mcp-thisway |
| Environment/configuration | `TOOLWAY_*` replaces `MCP_THISWAY_*`; one-time migration rewrites the current `.env` without runtime aliases |
| Hosted OAuth broker/relay | Removed with `apps/oauth-broker`; no `auth.runelay.com` requests remain |
| Custom remote MCP | Direct DCR/OAuth and custom client remain; relay retry is removed |
| Catalog connectors | Broker metadata is removed; no installed catalog state is migrated |
| OpenAPI connectors | Unaffected except inherited docs/branding cleanup |
| Google REST tools | Direct Google OAuth requires a user-owned client and secret |
| GitHub skill installer and `skills.sh` URL parsing | Provider/GitHub network dependency remains; Runelay branding/metadata is removed |
| Dashboard GitHub sign-in | Optional user-owned `GITHUB_CLIENT_ID`/secret remains independent of connector OAuth |
| Connector icons and fonts | Third-party CDN/font dependencies are reviewed separately; not treated as Runelay infrastructure |
| Release/version display | Continues to check updates, now from `bdombro/toolway` |
| OAuth error/help text | Toolway naming; direct OAuth and callback-path instructions replace broker/Claude compatibility copy |
| Activity source name | `runelay` reserved/internal name is replaced or removed with a local migration |
| API key prefix | New keys use a toolway-owned prefix; existing `rnl_` keys remain valid because their full stored credential still hashes/verifies |
| SQLite database and encrypted values | Database and encrypted rows are migrated once without losing existing values; no dual-key compatibility remains |
| Browser local state | Old `runelay-*` keys are migrated or reset; no permanent compatibility reads |
| Sponsorship and attribution | Retarget Sponsors and CLI funding prompts to `bdombro`; remove or replace other upstream ownership where required |
| Packaging, CI, local service install, release workflow | Renamed wherever product/package/service identity says mcp-thisway or Runelay |
| Cloudflare broker deployment | Deleted with `apps/oauth-broker` |
| README screenshots | Regenerate where visible product/UI branding changes to toolway |
| Documentation and tests | Rewrite old product commands, env names, URLs, brand, sponsorship, and upstream maintainer references |

## Out of scope

- Replacing external product APIs with offline equivalents.
- Verifying every unused catalog provider or preserving unused catalog connector installs.
- Re-architecting unrelated application URLs. OAuth keeps the existing default
  `/v1/oauth/callback`; only connector callback overrides are added.

## Acceptance checks

- Repository search finds no product-owned Runelay or mcp-thisway references, excluding historical attribution retained by intent.
- Default configuration makes no request to `auth.runelay.com`; broker, relay, CIMD, and `apps/oauth-broker` are absent.
- Direct catalog/custom OAuth uses `${PUBLIC_URL}<callbackPath>` and no hosted fallback.
- Current-machine database filename, encrypted values, hashes, and internal names migrate once without permanent legacy aliases or a dual-key reader.
- `toolway` is the executable/package/UI/config/service name; protocol concepts still use `MCP` and `/v1/mcp` remains a transport route.
- Typecheck, targeted OAuth and shared-schema tests, and the build pass. Catalog provider smoke tests are not required.

## Phases

- [Design](design/README.md) — proposed requirements
- Architecture — not started
- Implementation — not started
