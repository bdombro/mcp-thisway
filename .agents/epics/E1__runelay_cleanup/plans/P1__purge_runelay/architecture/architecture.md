# Architecture

## Change plan

Review order: **1. Atomic identity foundation -> 2. Migration and shared contracts -> 3. Direct OAuth -> 4. Mechanical rename -> 5. Obsolete deletion -> 6. Local assets and screenshots -> 7. Phase 3 verification**

### 1. Atomic identity foundation and exact moves

Atomic because package resolution or old/new path ownership cannot be split safely.

**Architecture:** Exclusive tasks preserve valid ownership. Wave 1 freezes foundations and path targets; Wave 2 updates moved-service importers; Phase 3 performs verification after all files land.

| File | Planned change | Tasks |
| --- | --- | --- |
| `package.json` | Rename the root and workspace package identities to toolway and regenerate one matching lockfile. | T001 |
| `apps/api/package.json` | Rename the root and workspace package identities to toolway and regenerate one matching lockfile. | T001 |
| `apps/cli/package.json` | Rename the root and workspace package identities to toolway and regenerate one matching lockfile. | T001 |
| `apps/web/package.json` | Rename the root and workspace package identities to toolway and regenerate one matching lockfile. | T001 |
| `packages/shared/package.json` | Rename the root and workspace package identities to toolway and regenerate one matching lockfile. | T001 |
| `bun.lock` | Rename the root and workspace package identities to toolway and regenerate one matching lockfile. | T001 |
| `apps/cli/src/services/mcp-thisway-api.service.ts` | Move the CLI HTTP API service to its toolway-owned path without changing its API. | T002 |
| `apps/cli/src/services/toolway-api.service.ts` | Move the CLI HTTP API service to its toolway-owned path without changing its API. | T002 |
| `bin/mcp-thisway` | Rename bin/mcp-thisway to bin/toolway and keep its executable behavior. | T003 |
| `bin/toolway` | Rename bin/mcp-thisway to bin/toolway and keep its executable behavior. | T003 |
| `bin/mcp-thisway-add` | Rename bin/mcp-thisway-add to bin/toolway-add and keep its executable behavior. | T004 |
| `bin/toolway-add` | Rename bin/mcp-thisway-add to bin/toolway-add and keep its executable behavior. | T004 |
| `bin/mcp-thisway-server` | Rename bin/mcp-thisway-server to bin/toolway-server and keep its executable behavior. | T005 |
| `bin/toolway-server` | Rename bin/mcp-thisway-server to bin/toolway-server and keep its executable behavior. | T005 |

### 2. Migration and shared contracts

Freeze local-state migration, callback formatting, attempt storage, and table shape before leaf edits.

**Architecture:** Exclusive tasks preserve valid ownership. Wave 1 freezes foundations and path targets; Wave 2 updates moved-service importers; Phase 3 performs verification after all files land.

| File | Planned change | Tasks |
| --- | --- | --- |
| `scripts/migrate-toolway-local-state.ts` | Create, explicitly execute once, verify, and remove a standalone local-state migrator for this machine. | T006 |
| `packages/shared/src/sources/oauth-callback.ts` | Own one shared callbackPath schema and URL formatter used by API validation and the web preview. | T007 |
| `packages/shared/src/sources/__tests__/oauth-callback.test.ts` | Own one shared callbackPath schema and URL formatter used by API validation and the web preview. | T007 |
| `packages/shared/src/index.ts` | Expose the frozen callback schema and URL formatter through the shared package entry point. | T432 |
| `apps/api/src/modules/oauth/repositories/oauth-attempt.repository.ts` | Persist and consume opaque OAuth attempts independently from mutable connector config. | T008 |
| `apps/api/src/modules/oauth/repositories/__tests__/oauth-attempt.repository.test.ts` | Persist and consume opaque OAuth attempts independently from mutable connector config. | T008 |
| `apps/api/src/db/schema.ts` | Add the runtime table needed for opaque, single-use OAuth attempts. | T009 |
| `apps/api/src/app.ts` | Place the dynamic OAuth callback dispatcher after all protected /v1 routes and /v1/* not-found, but before static and SPA fallback. | T010 |

### 3. Direct OAuth and callback routing

Direct provider OAuth, exact attempt state, safe route precedence, and own-client callback preview.

**Architecture:** Exclusive tasks preserve valid ownership. Wave 1 freezes foundations and path targets; Wave 2 updates moved-service importers; Phase 3 performs verification after all files land.

| File | Planned change | Tasks |
| --- | --- | --- |
| `apps/api/src/index.ts` | Rename startup identity, remove the 3118 compatibility listener, and start only the normal HOST/PORT Bun.serve instance. | T011 |
| `apps/api/src/modules/oauth/constants/oauth.constants.ts` | Own only direct-OAuth constants, including the default path, client name, completion path, provider-specific parameter policy, and no broker/Claude/CIMD/3118 values. | T012 |
| `apps/api/src/modules/oauth/providers/oauth-client.provider.ts` | Make OAuth provider behavior direct-only and bind state, redirect URI, and PKCE verifier to an opaque persisted attempt. | T013 |
| `apps/api/src/modules/oauth/services/oauth.service.ts` | Start and complete MCP and Google OAuth without relay retry, and load exchange inputs from the attempt id. | T014 |
| `apps/api/src/modules/oauth/routes/oauth.routes.ts` | Handle fixed /callback and dynamic callback paths by resolving opaque state and enforcing the saved redirect pathname. | T015 |
| `apps/api/src/modules/google/services/google-auth.service.ts` | Require user-owned Google client credentials and exchange directly with Google using the exact attempt redirect URI. | T016 |
| `apps/api/src/modules/catalog/constants/catalog.constants.ts` | Retain provider catalog entries while removing broker client, token URL, relay, CIMD, and hosted-auth metadata. | T017 |
| `apps/api/src/modules/catalog/services/catalog.service.ts` | Keep catalog install behavior while relying only on direct source OAuth configuration. | T018 |
| `packages/shared/src/sources/source.schema.ts` | Expose optional callbackPath on OAuth-capable source config and reject claudeCompat. | T019 |
| `apps/api/src/modules/sources/services/source.service.ts` | Clear broker/relay/Claude state and delete pending attempts when OAuth-relevant source config or client settings change. | T020 |
| `apps/api/src/modules/sources/types/source.types.ts` | Remove broker state types and retain only direct OAuth client, token, Google, and callback-related source state. | T021 |
| `apps/web/src/modules/sources/components/oauth-client-fields.tsx` | Replace the Claude toggle with Callback Path inside the own-client section and show the effective URL immediately below. | T022 |
| `apps/web/src/modules/sources/schemas/source-draft.schema.ts` | Carry callbackPath through the source draft and shared SourceConfig schema. | T023 |
| `apps/web/src/modules/sources/utils/source-draft.ts` | Initialize, hydrate, and submit callbackPath with no Claude compatibility state. | T024 |
| `apps/web/src/modules/sources/constants/source.constants.ts` | Remove 3118 compatibility constants and source the default callback path from the shared contract. | T025 |
| `apps/web/src/modules/sources/i18n.ts` | Replace Claude compatibility copy with Callback Path and direct-provider guidance. | T026 |

### 4. Mechanical Toolway rename and cleanup

Each remaining old-identity owner is changed independently; moved-service importers run in Wave 2.

**Architecture:** Exclusive tasks preserve valid ownership. Wave 1 freezes foundations and path targets; Wave 2 updates moved-service importers; Phase 3 performs verification after all files land.

| File | Planned change | Tasks |
| --- | --- | --- |
| `apps/web/src/styles.css` | Replace Google Fonts @import with a local Inter @font-face while preserving the current font stack and typography. | T027 |
| `apps/web/src/modules/catalog/components/connector-icon.tsx` | Resolve catalog Simple Icon slugs to self-hosted assets with the existing monogram fallback and local full-bleed handling. | T028 |
| `apps/web/src/modules/catalog/constants/catalog.constants.ts` | Delete the remote Simple Icons base and retain only local icon sets/catalog presentation metadata. | T029 |
| `apps/api/src/scripts/screenshot.ts` | Update screenshot selectors/fixtures and generated output identity for toolway. | T030 |
| `apps/api/src/scripts/screenshot-fixtures.ts` | Update demo identities, storage keys, URLs, and tw_ API-key examples used by screenshots. | T031 |
| `runelay-deps.md` | Remove the temporary dependency audit only after final search and migration verification evidence exists. | T034 |
| `.env.example` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T078 |
| `.github/FUNDING.yml` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T079 |
| `.github/ISSUE_TEMPLATE/bug.yml` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T080 |
| `.github/ISSUE_TEMPLATE/config.yml` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T081 |
| `AGENTS.md` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T082 |
| `CHANGELOG.md` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T083 |
| `CODE_OF_CONDUCT.md` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T084 |
| `CONTRIBUTING.md` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T085 |
| `LICENSE` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T086 |
| `README.md` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T087 |
| `ROADMAP.md` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T088 |
| `SECURITY.md` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T089 |
| `apps/api/src/__tests__/app-fallbacks.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T090 |
| `apps/api/src/__tests__/app.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T091 |
| `apps/api/src/config/env.schema.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/config/env.schema.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T092 |
| `apps/api/src/config/env.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/config/env.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T093 |
| `apps/api/src/db/__tests__/connection.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T094 |
| `apps/api/src/db/connection.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/db/connection.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T095 |
| `apps/api/src/db/constants.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/db/constants.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T096 |
| `apps/api/src/db/open-database.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T097 |
| `apps/api/src/modules/activity/__tests__/activity.routes.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T098 |
| `apps/api/src/modules/activity/constants/activity.constants.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/activity/constants/activity.constants.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T099 |
| `apps/api/src/modules/activity/repositories/activity.repository.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/activity/repositories/activity.repository.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T100 |
| `apps/api/src/modules/activity/routes/activity.routes.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/activity/routes/activity.routes.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T101 |
| `apps/api/src/modules/activity/services/activity.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/activity/services/activity.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T102 |
| `apps/api/src/modules/api-keys/__tests__/agent-keys.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T103 |
| `apps/api/src/modules/api-keys/__tests__/api-keys.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T104 |
| `apps/api/src/modules/api-keys/repositories/api-key.repository.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/api-keys/repositories/api-key.repository.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T105 |
| `apps/api/src/modules/api-keys/repositories/audit.repository.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/api-keys/repositories/audit.repository.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T106 |
| `apps/api/src/modules/api-keys/routes/api-keys.routes.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/api-keys/routes/api-keys.routes.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T107 |
| `apps/api/src/modules/api-keys/services/api-key.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/api-keys/services/api-key.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T108 |
| `apps/api/src/modules/api-keys/types/audit.types.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/api-keys/types/audit.types.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T109 |
| `apps/api/src/modules/auth/__tests__/auth.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T110 |
| `apps/api/src/modules/auth/constants/auth.constants.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/auth/constants/auth.constants.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T111 |
| `apps/api/src/modules/auth/lib/better-auth.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/auth/lib/better-auth.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T112 |
| `apps/api/src/modules/auth/lib/setup-token.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/auth/lib/setup-token.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T113 |
| `apps/api/src/modules/auth/middlewares/authenticate.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/auth/middlewares/authenticate.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T114 |
| `apps/api/src/modules/auth/repositories/membership.repository.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/auth/repositories/membership.repository.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T115 |
| `apps/api/src/modules/auth/routes/auth.routes.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/auth/routes/auth.routes.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T116 |
| `apps/api/src/modules/auth/services/auth.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/auth/services/auth.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T117 |
| `apps/api/src/modules/catalog/routes/__tests__/catalog.routes.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T118 |
| `apps/api/src/modules/catalog/routes/catalog.routes.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/catalog/routes/catalog.routes.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T119 |
| `apps/api/src/modules/catalog/types/catalog.types.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/catalog/types/catalog.types.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T120 |
| `apps/api/src/modules/cli/__tests__/cli.routes.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T121 |
| `apps/api/src/modules/cli/repositories/cli-auth.repository.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/cli/repositories/cli-auth.repository.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T122 |
| `apps/api/src/modules/cli/routes/cli.routes.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/cli/routes/cli.routes.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T123 |
| `apps/api/src/modules/cli/services/__tests__/cli-auth-code.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T124 |
| `apps/api/src/modules/cli/services/cli-auth.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/cli/services/cli-auth.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T125 |
| `apps/api/src/modules/connectors/clients/__tests__/mcp.client.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T126 |
| `apps/api/src/modules/connectors/clients/__tests__/openapi.client.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T127 |
| `apps/api/src/modules/connectors/clients/mcp.client.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/connectors/clients/mcp.client.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T128 |
| `apps/api/src/modules/connectors/clients/openapi.client.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/connectors/clients/openapi.client.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T129 |
| `apps/api/src/modules/connectors/constants/connector.constants.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/connectors/constants/connector.constants.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T130 |
| `apps/api/src/modules/connectors/services/__tests__/connection.service.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T131 |
| `apps/api/src/modules/connectors/services/connection.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/connectors/services/connection.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T132 |
| `apps/api/src/modules/connectors/types/connector.types.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/connectors/types/connector.types.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T133 |
| `apps/api/src/modules/context/__tests__/context.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T134 |
| `apps/api/src/modules/context/constants/context.constants.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/context/constants/context.constants.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T135 |
| `apps/api/src/modules/context/repositories/context.repository.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/context/repositories/context.repository.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T136 |
| `apps/api/src/modules/context/routes/context.routes.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/context/routes/context.routes.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T137 |
| `apps/api/src/modules/context/services/context.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/context/services/context.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T138 |
| `apps/api/src/modules/context/types/context.types.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/context/types/context.types.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T139 |
| `apps/api/src/modules/gateway/__tests__/gateway.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T140 |
| `apps/api/src/modules/gateway/constants/gateway.constants.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/gateway/constants/gateway.constants.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T141 |
| `apps/api/src/modules/gateway/mcp/gateway.server.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/gateway/mcp/gateway.server.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T142 |
| `apps/api/src/modules/gateway/mcp/tool-response.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/gateway/mcp/tool-response.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T143 |
| `apps/api/src/modules/gateway/sandbox/run-in-sandbox.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/gateway/sandbox/run-in-sandbox.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T144 |
| `apps/api/src/modules/gateway/services/__tests__/execute-sandbox.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T145 |
| `apps/api/src/modules/gateway/services/execute.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/gateway/services/execute.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T146 |
| `apps/api/src/modules/gateway/services/search.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/gateway/services/search.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T147 |
| `apps/api/src/modules/gateway/services/tool-call.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/gateway/services/tool-call.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T148 |
| `apps/api/src/modules/gateway/types/gateway.types.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/gateway/types/gateway.types.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T149 |
| `apps/api/src/modules/google/clients/__tests__/google.client.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T150 |
| `apps/api/src/modules/google/clients/google-api.client.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/google/clients/google-api.client.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T151 |
| `apps/api/src/modules/google/clients/google.client.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/google/clients/google.client.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T152 |
| `apps/api/src/modules/google/constants/google.constants.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/google/constants/google.constants.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T153 |
| `apps/api/src/modules/google/services/__tests__/google-auth.service.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T154 |
| `apps/api/src/modules/google/tools/__tests__/google-tools.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T155 |
| `apps/api/src/modules/google/tools/account.tools.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/google/tools/account.tools.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T156 |
| `apps/api/src/modules/google/tools/calendar.tools.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/google/tools/calendar.tools.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T157 |
| `apps/api/src/modules/google/tools/docs.tools.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/google/tools/docs.tools.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T158 |
| `apps/api/src/modules/google/tools/drive.tools.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/google/tools/drive.tools.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T159 |
| `apps/api/src/modules/google/tools/forms.tools.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/google/tools/forms.tools.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T160 |
| `apps/api/src/modules/google/tools/gmail.tools.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/google/tools/gmail.tools.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T161 |
| `apps/api/src/modules/google/tools/meet.tools.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/google/tools/meet.tools.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T162 |
| `apps/api/src/modules/google/tools/sheets.tools.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/google/tools/sheets.tools.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T163 |
| `apps/api/src/modules/google/tools/slides.tools.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/google/tools/slides.tools.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T164 |
| `apps/api/src/modules/google/types/google.types.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/google/types/google.types.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T165 |
| `apps/api/src/modules/google/utils/__tests__/google-scopes.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T166 |
| `apps/api/src/modules/google/utils/drive-link.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/google/utils/drive-link.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T167 |
| `apps/api/src/modules/google/utils/google-scopes.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/google/utils/google-scopes.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T168 |
| `apps/api/src/modules/google/utils/google-tool.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/google/utils/google-tool.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T169 |
| `apps/api/src/modules/memories/__tests__/memories.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T170 |
| `apps/api/src/modules/memories/__tests__/memory-graph.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T171 |
| `apps/api/src/modules/memories/repositories/memory.repository.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/memories/repositories/memory.repository.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T172 |
| `apps/api/src/modules/memories/routes/memories.routes.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/memories/routes/memories.routes.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T173 |
| `apps/api/src/modules/memories/services/memory.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/memories/services/memory.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T174 |
| `apps/api/src/modules/memories/types/memory.types.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/memories/types/memory.types.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T175 |
| `apps/api/src/modules/memories/utils/parse-links.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/memories/utils/parse-links.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T176 |
| `apps/api/src/modules/oauth/routes/__tests__/google-oauth.routes.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T177 |
| `apps/api/src/modules/oauth/routes/__tests__/oauth-custom-client.routes.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T178 |
| `apps/api/src/modules/oauth/routes/__tests__/oauth.routes.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T179 |
| `apps/api/src/modules/organizations/__tests__/organizations.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T180 |
| `apps/api/src/modules/organizations/routes/organizations.routes.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/organizations/routes/organizations.routes.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T181 |
| `apps/api/src/modules/organizations/services/organization.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/organizations/services/organization.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T182 |
| `apps/api/src/modules/seed/constants/seed.constants.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/seed/constants/seed.constants.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T183 |
| `apps/api/src/modules/skills/__tests__/github-skill.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T184 |
| `apps/api/src/modules/skills/__tests__/skills.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T185 |
| `apps/api/src/modules/skills/repositories/skill.repository.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/skills/repositories/skill.repository.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T186 |
| `apps/api/src/modules/skills/routes/skills.routes.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/skills/routes/skills.routes.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T187 |
| `apps/api/src/modules/skills/services/github-skill.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/skills/services/github-skill.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T188 |
| `apps/api/src/modules/skills/services/skill.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/skills/services/skill.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T189 |
| `apps/api/src/modules/skills/types/skill.types.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/skills/types/skill.types.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T190 |
| `apps/api/src/modules/sources/repositories/source.repository.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/sources/repositories/source.repository.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T191 |
| `apps/api/src/modules/sources/routes/__tests__/sources.routes.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T192 |
| `apps/api/src/modules/sources/routes/sources.routes.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/sources/routes/sources.routes.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T193 |
| `apps/api/src/modules/sources/services/auth-detection.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/sources/services/auth-detection.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T194 |
| `apps/api/src/modules/sources/services/source-policy.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/sources/services/source-policy.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T195 |
| `apps/api/src/modules/sources/types/source-policy.types.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/sources/types/source-policy.types.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T196 |
| `apps/api/src/modules/sources/utils/__tests__/private-address.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T197 |
| `apps/api/src/modules/sources/utils/guarded-fetch.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/sources/utils/guarded-fetch.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T198 |
| `apps/api/src/modules/sources/utils/redact-config.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/sources/utils/redact-config.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T199 |
| `apps/api/src/modules/sources/utils/url-hash.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/sources/utils/url-hash.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T200 |
| `apps/api/src/modules/system/__tests__/system.routes.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T201 |
| `apps/api/src/modules/system/constants/system.constants.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/system/constants/system.constants.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T202 |
| `apps/api/src/modules/system/services/version.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/modules/system/services/version.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T203 |
| `apps/api/src/scripts/seed.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/scripts/seed.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T204 |
| `apps/api/src/shared/crypto.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/shared/crypto.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T205 |
| `apps/api/src/shared/http.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/shared/http.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T206 |
| `apps/api/src/shared/types/app.types.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/shared/types/app.types.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T207 |
| `apps/api/src/shared/utils/page.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/api/src/shared/utils/page.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T208 |
| `apps/api/test/auth-helpers.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T209 |
| `apps/api/test/fixtures/web/index.html` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T210 |
| `apps/api/test/google-helpers.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T211 |
| `apps/api/test/helpers.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T212 |
| `apps/api/test/setup.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T213 |
| `apps/cli/build.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/build.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T214 |
| `apps/cli/src/commands/__tests__/call.command.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T215 |
| `apps/cli/src/commands/call.command.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/commands/call.command.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T216 |
| `apps/cli/src/commands/connect.command.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/commands/connect.command.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T217 |
| `apps/cli/src/commands/doctor.command.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/commands/doctor.command.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T218 |
| `apps/cli/src/commands/home.command.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/commands/home.command.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T219 |
| `apps/cli/src/commands/import.command.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/commands/import.command.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T220 |
| `apps/cli/src/commands/login.command.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/commands/login.command.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T221 |
| `apps/cli/src/commands/logout.command.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/commands/logout.command.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T222 |
| `apps/cli/src/commands/migrate.command.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/commands/migrate.command.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T223 |
| `apps/cli/src/commands/open.command.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/commands/open.command.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T224 |
| `apps/cli/src/commands/pull.command.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/commands/pull.command.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T225 |
| `apps/cli/src/commands/push.command.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/commands/push.command.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T226 |
| `apps/cli/src/commands/setup.command.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/commands/setup.command.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T227 |
| `apps/cli/src/commands/skills.command.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/commands/skills.command.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T228 |
| `apps/cli/src/commands/sponsor.command.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/commands/sponsor.command.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T229 |
| `apps/cli/src/commands/status.command.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/commands/status.command.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T230 |
| `apps/cli/src/commands/sync.command.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/commands/sync.command.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T231 |
| `apps/cli/src/config/env.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/config/env.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T232 |
| `apps/cli/src/constants/agent-memory.constants.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/constants/agent-memory.constants.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T233 |
| `apps/cli/src/constants/cli.constants.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/constants/cli.constants.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T234 |
| `apps/cli/src/constants/clients.constants.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/constants/clients.constants.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T235 |
| `apps/cli/src/constants/commands.constants.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/constants/commands.constants.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T236 |
| `apps/cli/src/constants/context.constants.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/constants/context.constants.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T237 |
| `apps/cli/src/constants/credential.constants.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/constants/credential.constants.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T238 |
| `apps/cli/src/constants/mcp-targets.constants.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/constants/mcp-targets.constants.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T239 |
| `apps/cli/src/constants/ui.constants.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/constants/ui.constants.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T240 |
| `apps/cli/src/index.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/index.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T241 |
| `apps/cli/src/lib/__tests__/banner.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T242 |
| `apps/cli/src/lib/__tests__/format.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T243 |
| `apps/cli/src/lib/__tests__/help.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T244 |
| `apps/cli/src/lib/__tests__/terminal.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T245 |
| `apps/cli/src/lib/__tests__/toml.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T246 |
| `apps/cli/src/lib/__tests__/ui.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T247 |
| `apps/cli/src/lib/__tests__/yaml.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T248 |
| `apps/cli/src/lib/banner.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/lib/banner.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T249 |
| `apps/cli/src/lib/terminal.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/lib/terminal.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T250 |
| `apps/cli/src/lib/ui.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/lib/ui.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T251 |
| `apps/cli/src/services/__tests__/agent-onboarding.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T252 |
| `apps/cli/src/services/__tests__/credential-reader.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T253 |
| `apps/cli/src/services/__tests__/doctor.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T254 |
| `apps/cli/src/services/__tests__/json-report.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T255 |
| `apps/cli/src/services/__tests__/mcp-registration.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T256 |
| `apps/cli/src/services/__tests__/memory-archive.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T257 |
| `apps/cli/src/services/__tests__/native-memory.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T258 |
| `apps/cli/src/services/__tests__/skill-materializer.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T259 |
| `apps/cli/src/services/__tests__/url-discovery.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T260 |
| `apps/cli/src/services/agent-keys.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/services/agent-keys.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T261 |
| `apps/cli/src/services/agent-report.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/services/agent-report.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T262 |
| `apps/cli/src/services/brief-writer.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/services/brief-writer.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T263 |
| `apps/cli/src/services/client-config.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/services/client-config.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T264 |
| `apps/cli/src/services/config.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/services/config.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T265 |
| `apps/cli/src/services/context-collector.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/services/context-collector.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T266 |
| `apps/cli/src/services/context-push.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/services/context-push.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T267 |
| `apps/cli/src/services/context-reader.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/services/context-reader.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T268 |
| `apps/cli/src/services/credential-reader.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/services/credential-reader.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T269 |
| `apps/cli/src/services/doctor.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/services/doctor.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T270 |
| `apps/cli/src/services/mcp-registration.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/services/mcp-registration.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T271 |
| `apps/cli/src/services/memory-archive.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/services/memory-archive.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T272 |
| `apps/cli/src/services/migration-plan.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/services/migration-plan.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T273 |
| `apps/cli/src/services/native-memory.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/services/native-memory.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T274 |
| `apps/cli/src/services/push-state.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/services/push-state.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T275 |
| `apps/cli/src/services/skill-materializer.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/services/skill-materializer.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T276 |
| `apps/cli/src/services/tool-approvals.service.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/services/tool-approvals.service.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T277 |
| `apps/cli/src/types/archive.types.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/types/archive.types.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T278 |
| `apps/cli/src/types/client-config.types.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/types/client-config.types.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T279 |
| `apps/cli/src/types/collect.types.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/types/collect.types.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T280 |
| `apps/cli/src/types/context.types.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/types/context.types.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T281 |
| `apps/cli/src/types/migration.types.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/types/migration.types.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T282 |
| `apps/cli/src/types/native-memory.types.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/cli/src/types/native-memory.types.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T283 |
| `apps/web/index.html` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/index.html with the frozen Toolway names and preserve actual MCP protocol concepts. | T284 |
| `apps/web/src/components/layout/app-shell.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/components/layout/app-shell.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T285 |
| `apps/web/src/components/layout/i18n.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/components/layout/i18n.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T286 |
| `apps/web/src/components/layout/icon-rail.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/components/layout/icon-rail.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T287 |
| `apps/web/src/components/layout/installed-source-group.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/components/layout/installed-source-group.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T288 |
| `apps/web/src/components/layout/installed-source-link.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/components/layout/installed-source-link.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T289 |
| `apps/web/src/components/layout/installed-sources.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/components/layout/installed-sources.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T290 |
| `apps/web/src/components/layout/mobile-top-bar.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/components/layout/mobile-top-bar.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T291 |
| `apps/web/src/components/layout/panel-section.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/components/layout/panel-section.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T292 |
| `apps/web/src/components/layout/panel-user-row.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/components/layout/panel-user-row.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T293 |
| `apps/web/src/components/layout/rail-user-menu.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/components/layout/rail-user-menu.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T294 |
| `apps/web/src/lib/api-client.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/lib/api-client.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T295 |
| `apps/web/src/lib/hidden-names.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/lib/hidden-names.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T296 |
| `apps/web/src/lib/i18n/errors.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/lib/i18n/errors.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T297 |
| `apps/web/src/lib/i18n/locale.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/lib/i18n/locale.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T298 |
| `apps/web/src/lib/i18n/messages/errors.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/lib/i18n/messages/errors.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T299 |
| `apps/web/src/lib/oauth-tab.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/lib/oauth-tab.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T300 |
| `apps/web/src/lib/sound.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/lib/sound.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T301 |
| `apps/web/src/lib/theme.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/lib/theme.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T302 |
| `apps/web/src/modules/activity/api/activity-calls.api.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/activity/api/activity-calls.api.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T303 |
| `apps/web/src/modules/activity/components/activity-row.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/activity/components/activity-row.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T304 |
| `apps/web/src/modules/activity/i18n.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/activity/i18n.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T305 |
| `apps/web/src/modules/api-keys/api/api-keys.api.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/api-keys/api/api-keys.api.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T306 |
| `apps/web/src/modules/api-keys/components/api-key-list.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/api-keys/components/api-key-list.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T307 |
| `apps/web/src/modules/api-keys/components/api-key-row.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/api-keys/components/api-key-row.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T308 |
| `apps/web/src/modules/api-keys/components/create-api-key-dialog.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/api-keys/components/create-api-key-dialog.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T309 |
| `apps/web/src/modules/api-keys/components/key-activity-row.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/api-keys/components/key-activity-row.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T310 |
| `apps/web/src/modules/api-keys/constants/client-snippets.constants.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/api-keys/constants/client-snippets.constants.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T311 |
| `apps/web/src/modules/api-keys/i18n.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/api-keys/i18n.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T312 |
| `apps/web/src/modules/auth/api/session.api.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/auth/api/session.api.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T313 |
| `apps/web/src/modules/auth/components/login-form.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/auth/components/login-form.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T314 |
| `apps/web/src/modules/auth/i18n.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/auth/i18n.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T315 |
| `apps/web/src/modules/catalog/api/catalog.api.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/catalog/api/catalog.api.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T316 |
| `apps/web/src/modules/catalog/components/add-account-dialog.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/catalog/components/add-account-dialog.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T317 |
| `apps/web/src/modules/catalog/components/catalog-item-actions.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/catalog/components/catalog-item-actions.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T318 |
| `apps/web/src/modules/catalog/components/catalog-item-row.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/catalog/components/catalog-item-row.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T319 |
| `apps/web/src/modules/catalog/components/catalog-section.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/catalog/components/catalog-section.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T320 |
| `apps/web/src/modules/catalog/components/connector-status-dot.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/catalog/components/connector-status-dot.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T321 |
| `apps/web/src/modules/catalog/components/featured-connector-card.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/catalog/components/featured-connector-card.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T322 |
| `apps/web/src/modules/catalog/components/installed-connector-menu.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/catalog/components/installed-connector-menu.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T323 |
| `apps/web/src/modules/catalog/hooks/use-catalog-actions.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/catalog/hooks/use-catalog-actions.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T324 |
| `apps/web/src/modules/cli/api/cli-auth.api.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/cli/api/cli-auth.api.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T325 |
| `apps/web/src/modules/cli/components/cli-authorize-card.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/cli/components/cli-authorize-card.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T326 |
| `apps/web/src/modules/cli/i18n.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/cli/i18n.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T327 |
| `apps/web/src/modules/memory/api/memories.api.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/memory/api/memories.api.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T328 |
| `apps/web/src/modules/memory/components/create-memory-dialog.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/memory/components/create-memory-dialog.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T329 |
| `apps/web/src/modules/memory/components/delete-memory-button.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/memory/components/delete-memory-button.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T330 |
| `apps/web/src/modules/memory/components/memory-detail.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/memory/components/memory-detail.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T331 |
| `apps/web/src/modules/memory/components/memory-editor.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/memory/components/memory-editor.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T332 |
| `apps/web/src/modules/memory/components/memory-links.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/memory/components/memory-links.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T333 |
| `apps/web/src/modules/memory/components/memory-pin-switch.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/memory/components/memory-pin-switch.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T334 |
| `apps/web/src/modules/memory/components/memory-row.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/memory/components/memory-row.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T335 |
| `apps/web/src/modules/memory/components/memory-type-pill.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/memory/components/memory-type-pill.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T336 |
| `apps/web/src/modules/memory/components/memory-version-item.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/memory/components/memory-version-item.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T337 |
| `apps/web/src/modules/memory/components/memory-versions-panel.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/memory/components/memory-versions-panel.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T338 |
| `apps/web/src/modules/memory/constants/memory.constants.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/memory/constants/memory.constants.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T339 |
| `apps/web/src/modules/memory/hooks/use-memory-cache.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/memory/hooks/use-memory-cache.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T340 |
| `apps/web/src/modules/memory/hooks/use-memory-graph.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/memory/hooks/use-memory-graph.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T341 |
| `apps/web/src/modules/memory/i18n.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/memory/i18n.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T342 |
| `apps/web/src/modules/memory/utils/memory-graph.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/memory/utils/memory-graph.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T343 |
| `apps/web/src/modules/onboarding/api/onboarding.api.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/onboarding/api/onboarding.api.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T344 |
| `apps/web/src/modules/onboarding/components/getting-started-card.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/onboarding/components/getting-started-card.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T345 |
| `apps/web/src/modules/organizations/api/organizations.api.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/organizations/api/organizations.api.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T346 |
| `apps/web/src/modules/organizations/components/create-organization-dialog.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/organizations/components/create-organization-dialog.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T347 |
| `apps/web/src/modules/organizations/components/delete-organization-dialog.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/organizations/components/delete-organization-dialog.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T348 |
| `apps/web/src/modules/organizations/components/organization-logo-field.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/organizations/components/organization-logo-field.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T349 |
| `apps/web/src/modules/organizations/components/organization-name-field.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/organizations/components/organization-name-field.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T350 |
| `apps/web/src/modules/organizations/components/organization-option.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/organizations/components/organization-option.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T351 |
| `apps/web/src/modules/organizations/components/organization-switcher.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/organizations/components/organization-switcher.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T352 |
| `apps/web/src/modules/organizations/hooks/use-delete-organization.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/organizations/hooks/use-delete-organization.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T353 |
| `apps/web/src/modules/organizations/hooks/use-switch-organization.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/organizations/hooks/use-switch-organization.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T354 |
| `apps/web/src/modules/organizations/hooks/use-update-organization.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/organizations/hooks/use-update-organization.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T355 |
| `apps/web/src/modules/overview/api/activity.api.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/overview/api/activity.api.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T356 |
| `apps/web/src/modules/overview/components/calls-widget.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/overview/components/calls-widget.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T357 |
| `apps/web/src/modules/overview/components/connections-widget.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/overview/components/connections-widget.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T358 |
| `apps/web/src/modules/overview/components/daily-activity-widget.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/overview/components/daily-activity-widget.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T359 |
| `apps/web/src/modules/overview/components/day-tooltip-content.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/overview/components/day-tooltip-content.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T360 |
| `apps/web/src/modules/overview/components/error-day-strip.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/overview/components/error-day-strip.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T361 |
| `apps/web/src/modules/overview/components/error-rate-widget.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/overview/components/error-rate-widget.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T362 |
| `apps/web/src/modules/overview/components/overview-dashboard.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/overview/components/overview-dashboard.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T363 |
| `apps/web/src/modules/overview/components/overview-widgets.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/overview/components/overview-widgets.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T364 |
| `apps/web/src/modules/overview/components/ranked-bar-row.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/overview/components/ranked-bar-row.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T365 |
| `apps/web/src/modules/overview/components/recent-memories-widget.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/overview/components/recent-memories-widget.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T366 |
| `apps/web/src/modules/overview/components/recent-skills-widget.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/overview/components/recent-skills-widget.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T367 |
| `apps/web/src/modules/overview/components/recent-usage-row.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/overview/components/recent-usage-row.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T368 |
| `apps/web/src/modules/overview/components/stacked-day-bar.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/overview/components/stacked-day-bar.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T369 |
| `apps/web/src/modules/overview/components/top-connectors-widget.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/overview/components/top-connectors-widget.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T370 |
| `apps/web/src/modules/overview/components/top-tools-widget.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/overview/components/top-tools-widget.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T371 |
| `apps/web/src/modules/overview/components/usage-by-kind-widget.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/overview/components/usage-by-kind-widget.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T372 |
| `apps/web/src/modules/overview/constants/overview-preview.constants.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/overview/constants/overview-preview.constants.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T373 |
| `apps/web/src/modules/reconnect/components/reconnect-row.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/reconnect/components/reconnect-row.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T374 |
| `apps/web/src/modules/reconnect/i18n.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/reconnect/i18n.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T375 |
| `apps/web/src/modules/search/api/search.api.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/search/api/search.api.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T376 |
| `apps/web/src/modules/settings/api/profile.api.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/settings/api/profile.api.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T377 |
| `apps/web/src/modules/settings/components/about-section.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/settings/components/about-section.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T378 |
| `apps/web/src/modules/settings/components/profile-name-field.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/settings/components/profile-name-field.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T379 |
| `apps/web/src/modules/settings/components/profile-photo-field.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/settings/components/profile-photo-field.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T380 |
| `apps/web/src/modules/settings/i18n.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/settings/i18n.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T381 |
| `apps/web/src/modules/setup/components/setup-celebration-dialog.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/setup/components/setup-celebration-dialog.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T382 |
| `apps/web/src/modules/setup/i18n.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/setup/i18n.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T383 |
| `apps/web/src/modules/setup/stores/setup-marks.store.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/setup/stores/setup-marks.store.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T384 |
| `apps/web/src/modules/setup/utils/agent-presence.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/setup/utils/agent-presence.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T385 |
| `apps/web/src/modules/skills/api/skills.api.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/skills/api/skills.api.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T386 |
| `apps/web/src/modules/skills/components/add-skill-dialog.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/skills/components/add-skill-dialog.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T387 |
| `apps/web/src/modules/skills/components/skill-body.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/skills/components/skill-body.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T388 |
| `apps/web/src/modules/skills/components/skill-detail.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/skills/components/skill-detail.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T389 |
| `apps/web/src/modules/skills/components/skill-files.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/skills/components/skill-files.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T390 |
| `apps/web/src/modules/skills/components/skill-row.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/skills/components/skill-row.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T391 |
| `apps/web/src/modules/skills/hooks/use-skill-toggle.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/skills/hooks/use-skill-toggle.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T392 |
| `apps/web/src/modules/skills/i18n.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/skills/i18n.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T393 |
| `apps/web/src/modules/sources/api/sources.api.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/sources/api/sources.api.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T394 |
| `apps/web/src/modules/sources/components/add-source-dialog.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/sources/components/add-source-dialog.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T395 |
| `apps/web/src/modules/sources/components/google-oauth-client-form.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/sources/components/google-oauth-client-form.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T396 |
| `apps/web/src/modules/sources/components/google-source-panel.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/sources/components/google-source-panel.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T397 |
| `apps/web/src/modules/sources/components/google-source-summary.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/sources/components/google-source-summary.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T398 |
| `apps/web/src/modules/sources/components/import-dialog.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/sources/components/import-dialog.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T399 |
| `apps/web/src/modules/sources/components/rename-source-dialog.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/sources/components/rename-source-dialog.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T400 |
| `apps/web/src/modules/sources/components/source-card.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/sources/components/source-card.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T401 |
| `apps/web/src/modules/sources/components/source-connect-button.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/sources/components/source-connect-button.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T402 |
| `apps/web/src/modules/sources/components/source-detail.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/sources/components/source-detail.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T403 |
| `apps/web/src/modules/sources/components/source-editor.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/sources/components/source-editor.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T404 |
| `apps/web/src/modules/sources/components/source-list.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/sources/components/source-list.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T405 |
| `apps/web/src/modules/sources/components/source-status-dot.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/sources/components/source-status-dot.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T406 |
| `apps/web/src/modules/sources/components/source-tools-section.tsx` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/sources/components/source-tools-section.tsx with the frozen Toolway names and preserve actual MCP protocol concepts. | T407 |
| `apps/web/src/modules/sources/hooks/use-source-actions.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/sources/hooks/use-source-actions.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T408 |
| `apps/web/src/modules/sources/utils/agent-local.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/sources/utils/agent-local.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T409 |
| `apps/web/src/modules/sources/utils/source-target.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/sources/utils/source-target.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T410 |
| `apps/web/src/modules/system/api/system.api.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/src/modules/system/api/system.api.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T411 |
| `apps/web/test/errors.test.ts` | Update this dedicated test's fixtures and assertions to the Toolway identity while preserving its behavioral intent. | T412 |
| `apps/web/vite.config.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in apps/web/vite.config.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T413 |
| `docs/features/README.md` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T414 |
| `docs/features/access.md` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T415 |
| `docs/features/activity.md` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T416 |
| `docs/features/cli.md` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T417 |
| `docs/features/configuration.md` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T418 |
| `docs/features/connectors.md` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T419 |
| `docs/features/context-and-briefs.md` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T420 |
| `docs/features/mcp-gateway.md` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T421 |
| `docs/features/memories.md` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T422 |
| `docs/features/skills.md` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T423 |
| `docs/oauth/README.md` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T424 |
| `docs/oauth/harnesses/README.md` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T425 |
| `docs/oauth/harnesses/claude.md` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T426 |
| `docs/oauth/harnesses/cursor.md` | Rewrite this owned document/config so its commands, package names, URLs, contacts, and identity are Toolway-owned while preserving MCP protocol terminology. | T427 |
| `justfile` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in justfile with the frozen Toolway names and preserve actual MCP protocol concepts. | T428 |
| `packages/shared/src/auth/auth.constants.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in packages/shared/src/auth/auth.constants.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T429 |
| `packages/shared/src/importers/parse-client-config.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in packages/shared/src/importers/parse-client-config.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T430 |
| `packages/shared/src/result/errors.constants.ts` | Replace every product-owned mcp-thisway/Runelay/old env/local identity reference in packages/shared/src/result/errors.constants.ts with the frozen Toolway names and preserve actual MCP protocol concepts. | T431 |

### 5. Hosted infrastructure and obsolete artifacts

Delete broker/workers and obsolete assets only after direct replacements and verification evidence exist.

**Architecture:** Exclusive tasks preserve valid ownership. Wave 1 freezes foundations and path targets; Wave 2 updates moved-service importers; Phase 3 performs verification after all files land.

| File | Planned change | Tasks |
| --- | --- | --- |
| `apps/oauth-broker/README.md` | Delete the Cloudflare OAuth broker, relay, page, state, tests, package, and deployment config. | T032 |
| `apps/oauth-broker/package.json` | Delete the Cloudflare OAuth broker, relay, page, state, tests, package, and deployment config. | T032 |
| `apps/oauth-broker/src/__tests__/broker.test.ts` | Delete the Cloudflare OAuth broker, relay, page, state, tests, package, and deployment config. | T032 |
| `apps/oauth-broker/src/broker.ts` | Delete the Cloudflare OAuth broker, relay, page, state, tests, package, and deployment config. | T032 |
| `apps/oauth-broker/src/index.ts` | Delete the Cloudflare OAuth broker, relay, page, state, tests, package, and deployment config. | T032 |
| `apps/oauth-broker/src/page.ts` | Delete the Cloudflare OAuth broker, relay, page, state, tests, package, and deployment config. | T032 |
| `apps/oauth-broker/src/providers.ts` | Delete the Cloudflare OAuth broker, relay, page, state, tests, package, and deployment config. | T032 |
| `apps/oauth-broker/src/state.ts` | Delete the Cloudflare OAuth broker, relay, page, state, tests, package, and deployment config. | T032 |
| `apps/oauth-broker/tsconfig.json` | Delete the Cloudflare OAuth broker, relay, page, state, tests, package, and deployment config. | T032 |
| `apps/oauth-broker/wrangler.jsonc` | Delete the Cloudflare OAuth broker, relay, page, state, tests, package, and deployment config. | T032 |
| `apps/api/src/modules/oauth/routes/__tests__/oauth-broker.routes.test.ts` | Delete API broker utilities, broker-only types, and route tests whose behavior has been replaced by direct OAuth attempt tests. | T033 |
| `apps/api/src/modules/oauth/routes/__tests__/oauth-cimd.routes.test.ts` | Delete API broker utilities, broker-only types, and route tests whose behavior has been replaced by direct OAuth attempt tests. | T033 |
| `apps/api/src/modules/oauth/routes/__tests__/oauth-relay.routes.test.ts` | Delete API broker utilities, broker-only types, and route tests whose behavior has been replaced by direct OAuth attempt tests. | T033 |
| `apps/api/src/modules/oauth/types/oauth.types.ts` | Delete API broker utilities, broker-only types, and route tests whose behavior has been replaced by direct OAuth attempt tests. | T033 |
| `apps/api/src/modules/oauth/utils/oauth-broker.ts` | Delete API broker utilities, broker-only types, and route tests whose behavior has been replaced by direct OAuth attempt tests. | T033 |
| `docs/images/banner-dark.svg` | Delete the two unreferenced Runelay-era banner assets. | T035 |
| `docs/images/banner-light.svg` | Delete the two unreferenced Runelay-era banner assets. | T035 |

### 6. Self-hosted assets and Toolway screenshots

Bundle local assets explicitly and regenerate the exact README images listed by D1.

**Architecture:** Exclusive tasks preserve valid ownership. Wave 1 freezes foundations and path targets; Wave 2 updates moved-service importers; Phase 3 performs verification after all files land.

| File | Planned change | Tasks |
| --- | --- | --- |
| `docs/images/dark-overview.webp` | Regenerate or replace docs/images/dark-overview.webp with Toolway-owned visible identity. | T036 |
| `docs/images/light-overview.webp` | Regenerate or replace docs/images/light-overview.webp with Toolway-owned visible identity. | T037 |
| `docs/images/features/catalog.webp` | Regenerate or replace docs/images/features/catalog.webp with Toolway-owned visible identity. | T038 |
| `docs/images/features/keys.webp` | Regenerate or replace docs/images/features/keys.webp with Toolway-owned visible identity. | T039 |
| `docs/images/features/memory.webp` | Regenerate or replace docs/images/features/memory.webp with Toolway-owned visible identity. | T040 |
| `docs/images/features/setup.webp` | Regenerate or replace docs/images/features/setup.webp with Toolway-owned visible identity. | T041 |
| `docs/images/features/skills.webp` | Regenerate or replace docs/images/features/skills.webp with Toolway-owned visible identity. | T042 |
| `docs/images/features/usage.webp` | Regenerate or replace docs/images/features/usage.webp with Toolway-owned visible identity. | T043 |
| `docs/images/logo.svg` | Regenerate or replace docs/images/logo.svg with Toolway-owned visible identity. | T044 |
| `apps/web/public/favicon.svg` | Regenerate or replace apps/web/public/favicon.svg with Toolway-owned visible identity. | T045 |
| `apps/web/public/apple-touch-icon.png` | Regenerate or replace apps/web/public/apple-touch-icon.png with Toolway-owned visible identity. | T046 |
| `apps/web/public/fonts/inter-latin.woff2` | Add the local Inter variable font consumed by styles.css. | T047 |
| `apps/web/public/logos/simple-icons/atlassian.svg` | Add the self-hosted Simple Icons SVG for atlassian. | T048 |
| `apps/web/public/logos/simple-icons/buffer.svg` | Add the self-hosted Simple Icons SVG for buffer. | T049 |
| `apps/web/public/logos/simple-icons/canva.svg` | Add the self-hosted Simple Icons SVG for canva. | T050 |
| `apps/web/public/logos/simple-icons/cloudflare.svg` | Add the self-hosted Simple Icons SVG for cloudflare. | T051 |
| `apps/web/public/logos/simple-icons/github.svg` | Add the self-hosted Simple Icons SVG for github. | T052 |
| `apps/web/public/logos/simple-icons/gmail.svg` | Add the self-hosted Simple Icons SVG for gmail. | T053 |
| `apps/web/public/logos/simple-icons/google.svg` | Add the self-hosted Simple Icons SVG for google. | T054 |
| `apps/web/public/logos/simple-icons/googlecalendar.svg` | Add the self-hosted Simple Icons SVG for googlecalendar. | T055 |
| `apps/web/public/logos/simple-icons/googledocs.svg` | Add the self-hosted Simple Icons SVG for googledocs. | T056 |
| `apps/web/public/logos/simple-icons/googledrive.svg` | Add the self-hosted Simple Icons SVG for googledrive. | T057 |
| `apps/web/public/logos/simple-icons/googleforms.svg` | Add the self-hosted Simple Icons SVG for googleforms. | T058 |
| `apps/web/public/logos/simple-icons/googlemeet.svg` | Add the self-hosted Simple Icons SVG for googlemeet. | T059 |
| `apps/web/public/logos/simple-icons/googlesheets.svg` | Add the self-hosted Simple Icons SVG for googlesheets. | T060 |
| `apps/web/public/logos/simple-icons/googleslides.svg` | Add the self-hosted Simple Icons SVG for googleslides. | T061 |
| `apps/web/public/logos/simple-icons/huggingface.svg` | Add the self-hosted Simple Icons SVG for huggingface. | T062 |
| `apps/web/public/logos/simple-icons/linear.svg` | Add the self-hosted Simple Icons SVG for linear. | T063 |
| `apps/web/public/logos/simple-icons/neon.svg` | Add the self-hosted Simple Icons SVG for neon. | T064 |
| `apps/web/public/logos/simple-icons/netlify.svg` | Add the self-hosted Simple Icons SVG for netlify. | T065 |
| `apps/web/public/logos/simple-icons/notion.svg` | Add the self-hosted Simple Icons SVG for notion. | T066 |
| `apps/web/public/logos/simple-icons/paypal.svg` | Add the self-hosted Simple Icons SVG for paypal. | T067 |
| `apps/web/public/logos/simple-icons/posthog.svg` | Add the self-hosted Simple Icons SVG for posthog. | T068 |
| `apps/web/public/logos/simple-icons/prisma.svg` | Add the self-hosted Simple Icons SVG for prisma. | T069 |
| `apps/web/public/logos/simple-icons/resend.svg` | Add the self-hosted Simple Icons SVG for resend. | T070 |
| `apps/web/public/logos/simple-icons/sentry.svg` | Add the self-hosted Simple Icons SVG for sentry. | T071 |
| `apps/web/public/logos/simple-icons/stripe.svg` | Add the self-hosted Simple Icons SVG for stripe. | T072 |
| `apps/web/public/logos/simple-icons/supabase.svg` | Add the self-hosted Simple Icons SVG for supabase. | T073 |
| `apps/web/public/logos/simple-icons/vercel.svg` | Add the self-hosted Simple Icons SVG for vercel. | T074 |
| `apps/web/public/logos/simple-icons/webflow.svg` | Add the self-hosted Simple Icons SVG for webflow. | T075 |

### Test direct OAuth route matrix

| File | Planned change | Tasks |
| --- | --- | --- |
| `apps/api/src/modules/oauth/routes/__tests__/oauth-attempts.routes.test.ts` | Cover exact callback path, opaque state, config-drift, stale/missing state, and distinct error behavior at the route boundary. | T076 |

### Test shared path validation matrix

| File | Planned change | Tasks |
| --- | --- | --- |
| `apps/web/src/modules/sources/components/__tests__/oauth-client-fields.test.tsx` | Verify the own-client callback field placement and live preview against the shared valid/invalid contract. | T077 |

## Boundaries

| Boundary | Owner | Stable invariant |
| --- | --- | --- |
| Identity and package graph | T001-T005 plus one-file rename tasks | No old product identity or aliases; package/lock and path moves are atomic |
| Disposable migration | T006 plus renamed storage owners | Old keys exist only during explicit migration; database transaction and file rename are ordered |
| Callback schema/preview | T007 | One shared validation/format contract across server and web |
| OAuth attempt persistence | T008 | Opaque, source-bound, exact-redirect, single-use attempt |
| Direct OAuth wiring | specialized provider/service/route tasks | No broker/relay/CIMD; exact attempt state |
| Web assets | individually owned icon/font tasks | No third-party font/icon request |

## Runtime flow

1. Toolway CLI and service start under renamed paths and `TOOLWAY_*` config.
2. A source login creates an opaque attempt containing source identity, sealed PKCE verifier, exact redirect URI, and timestamp before the provider opens.
3. Google/GitHub or MCP DCR receives that direct URI and returns to the normal-origin callback.
4. The dynamic dispatcher loads by state, enforces the exact saved pathname, then the service exchanges directly using saved state.
5. Success or terminal failure consumes the attempt; unknown or stale state falls through without tokens.
6. Dashboard icon/font requests resolve only to local assets.

## Data and state

The migrator owns transition from old DB/KDF/env paths; production owns only Toolway state. OAuth attempts are a short-lived table and are not a compatibility store. Existing `rnl_` credentials remain full stored values, while new keys are issued with `tw_`. Browser and CLI legacy state migrate or reset once, with no permanent reader.

## Reliability and security

| Failure | Required behavior | Owner |
| --- | --- | --- |
| Encrypted-row preflight fails | Stop before SQLite mutation; original database readable | T006 |
| Migration transaction/rename fails | Roll back before commit or retain backup/original path | T006 |
| Callback path invalid | Field-specific INVALID_INPUT, no attempt created | shared schema + route tasks |
| State wrong/missing/stale | No token exchange; unknown reaches fallback; no cross-source completion | attempt + route tasks |
| Config edited mid-flow | Saved exact redirect URI still used | attempt/provider tasks |
| Provider rejects callback/client | Direct remediation, distinct from local mismatch | service tasks |
| Token exchange fails | Terminal attempt consumed and source remains needs_auth with error | service tasks |
| Local asset missing | Existing monogram/system fallback, no remote retry | icon/font tasks |

## Topic index

- [Identity, local state, and delivery](topics/identity.md)
- [Direct OAuth](topics/oauth.md)

## Constraints inherited from design

- [D1/R1-R20](../design/D1_runelay_purge.md) are the observable contract.
- [F1/O1](../design/feasibility/F1__oauth_callback_dispatch.md#O1) fixes route precedence and exact-state dispatch.
- Provider smoke tests, unrelated route redesign, and hosted OAuth compatibility are not part of this architecture.
