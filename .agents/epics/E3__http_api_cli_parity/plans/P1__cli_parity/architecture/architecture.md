# Architecture

## Overview

The API gains user-bound CLI keys, unredacted reads for people, partial source PATCH, tool detail, and a reconnect cooldown. The CLI becomes a noun/verb client over those `/v1` routes with one JSON contract: data on success, `{"error":{code,message}}` on failure, exit 2 for usage and 1 for everything else.

## Change plan

Review order: **1. API auth, sources, tools -> 2. CLI foundation -> 3. Noun commands -> 4. Docs**

### 1. API auth, sources, and tools

Lands first because every CLI noun depends on user keys passing session/account routes and on the new tool and PATCH behavior.

**Architecture:** One key-resolution helper in `authenticate.ts` turns a key into `user_key` (metadata `userId`, user and role loaded per request) or `api_key`. Redaction keys off `authMethod === "api_key"`. `updateSource` owns the config merge and validates the merged result. `listLiveTools` owns the cooldown; explicit connects ignore it. See [api](topics/api.md).

| File | Planned change | Tasks |
| --- | --- | --- |
| `packages/shared/src/result/errors.constants.ts` | Add the USAGE error code | T001 |
| `packages/shared/src/activity/activity.schema.ts` | Add schemas to tool search query | T002 |
| `packages/shared/src/sources/source.schema.ts` | Loosen source PATCH config to a partial record | T003 |
| `apps/api/src/modules/gateway/types/gateway.types.ts` | Add schemas to SearchToolsInput | T004 |
| `apps/api/src/modules/gateway/constants/gateway.constants.ts` | Add the source retry cooldown constant | T005 |
| `apps/api/src/modules/gateway/services/search.service.ts` | Lift the detail limit when schemas is set | T006 |
| `apps/api/src/modules/connectors/services/connection.service.ts` | Skip errored sources during cooldown | T007 |
| `apps/api/src/modules/connectors/services/__tests__/connection.service.test.ts` | Tests: skip errored sources during cooldown | T007 |
| `apps/api/src/modules/activity/routes/activity.routes.ts` | Add GET /v1/tools/:target | T008 |
| `apps/api/src/modules/activity/__tests__/activity.routes.test.ts` | Tests: add GET /v1/tools/:target | T008 |
| `apps/api/src/modules/auth/types/auth.types.ts` | Add the user_key auth method | T009 |
| `apps/api/src/shared/types/app.types.ts` | Widen SessionEnv for user keys | T010 |
| `apps/api/src/modules/auth/lib/better-auth.ts` | Enable API key metadata | T011 |
| `apps/api/src/modules/auth/repositories/user.repository.ts` | Add findUser | T012 |
| `apps/api/src/modules/auth/services/auth.service.ts` | Read user binding from key metadata | T013 |
| `apps/api/src/modules/auth/middlewares/authenticate.ts` | Resolve user keys in every middleware | T014 |
| `apps/api/src/modules/auth/__tests__/auth.test.ts` | Tests: resolve user keys in every middleware | T014 |
| `apps/api/src/modules/api-keys/services/api-key.service.ts` | Accept metadata when creating keys | T015 |
| `apps/api/src/modules/cli/services/cli-auth.service.ts` | Bind approved CLI keys to the user | T016 |
| `apps/api/src/modules/api-keys/routes/api-keys.routes.ts` | Rename key secret route to reveal | T017 |
| `apps/api/src/modules/api-keys/__tests__/api-keys.test.ts` | Tests: rename key secret route to reveal | T017 |
| `apps/web/src/modules/api-keys/api/api-keys.api.ts` | Point the web key reveal at /reveal | T018 |
| `apps/api/src/modules/sources/services/source-policy.service.ts` | Allow stdio for user keys | T019 |
| `apps/api/src/modules/sources/routes/sources.routes.ts` | Unredact for users and pass partial PATCH | T020 |
| `apps/api/src/modules/sources/routes/__tests__/sources.routes.test.ts` | Tests: unredact for users and pass partial PATCH | T020 |
| `apps/api/src/modules/sources/services/source.service.ts` | Merge partial config with stored secrets | T021 |
| `apps/api/src/modules/sources/utils/redact-config.ts` | Export the redaction marker | T022 |
| `apps/api/src/modules/organizations/services/organization.service.ts` | Create organizations without session headers | T023 |
| `apps/api/src/modules/organizations/routes/organizations.routes.ts` | Keep /active session-only | T024 |
| `apps/api/src/modules/organizations/__tests__/organizations.test.ts` | Tests: keep /active session-only | T024 |

### 2. CLI foundation

Freezes the shared CLI contract (dispatch, tables, JSON envelope, exit codes, API client, help) that every noun command consumes.

**Architecture:** `index.ts` is the only place that prints errors and sets exit codes. `lib/noun.ts` owns verb dispatch and removal confirmation; `lib/table.ts` owns rendering. Aliases and `import` leave the registry. See [cli](topics/cli.md).

| File | Planned change | Tasks |
| --- | --- | --- |
| `apps/cli/src/index.ts` | Own the JSON error envelope and exit codes | T030 |
| `apps/cli/src/lib/json-output.ts` | Keep JSON output helpers minimal | T031 |
| `apps/cli/src/lib/table.ts` | Add the table renderer | T032 |
| `apps/cli/src/lib/__tests__/table.test.ts` | Tests: add the table renderer | T032 |
| `apps/cli/src/lib/noun.ts` | Add the noun dispatcher | T033 |
| `apps/cli/src/lib/__tests__/noun.test.ts` | Tests: add the noun dispatcher | T033 |
| `apps/cli/src/services/toolway-api.service.ts` | Export callApi with PATCH | T034 |
| `apps/cli/src/constants/cli.constants.ts` | Add noun groups and remove aliases | T035 |
| `apps/cli/src/constants/commands.constants.ts` | Register noun commands | T036 |
| `apps/cli/src/lib/help.ts` | Render noun groups in help | T037 |
| `apps/cli/src/lib/__tests__/help.test.ts` | Tests: render noun groups in help | T037 |
| `apps/cli/src/constants/ui.constants.ts` | Add noun icons | T038 |
| `apps/cli/src/types/json-report.types.ts` | Drop ok from JSON report types | T039 |
| `apps/cli/src/services/__tests__/json-report.test.ts` | Tests: update JSON report tests | T040 |

### 3. Noun commands

Adds the nine nouns and moves existing commands onto the new JSON contract.

**Architecture:** Each noun file owns its verbs and talks to the API only through `callApi`. `sources add` absorbs `import`; `skills install` replaces `skills add`; `call --json` prints the raw result.

| File | Planned change | Tasks |
| --- | --- | --- |
| `apps/cli/src/commands/tools.command.ts` | Add tools command | T050 |
| `apps/cli/src/commands/__tests__/tools.command.test.ts` | Tests: add tools command | T050 |
| `apps/cli/src/commands/sources.command.ts` | Add sources command | T051 |
| `apps/cli/src/commands/__tests__/sources.command.test.ts` | Tests: add sources command | T051 |
| `apps/cli/src/commands/activity.command.ts` | Add activity command | T052 |
| `apps/cli/src/commands/__tests__/activity.command.test.ts` | Tests: add activity command | T052 |
| `apps/cli/src/commands/memories.command.ts` | Add memories command | T053 |
| `apps/cli/src/commands/__tests__/memories.command.test.ts` | Tests: add memories command | T053 |
| `apps/cli/src/commands/skills.command.ts` | Rewrite skills command as a noun | T054 |
| `apps/cli/src/commands/__tests__/skills.command.test.ts` | Tests: rewrite skills command as a noun | T054 |
| `apps/cli/src/commands/catalog.command.ts` | Add catalog command | T055 |
| `apps/cli/src/commands/__tests__/catalog.command.test.ts` | Tests: add catalog command | T055 |
| `apps/cli/src/commands/context.command.ts` | Add context command | T056 |
| `apps/cli/src/commands/__tests__/context.command.test.ts` | Tests: add context command | T056 |
| `apps/cli/src/commands/keys.command.ts` | Add keys command | T057 |
| `apps/cli/src/commands/__tests__/keys.command.test.ts` | Tests: add keys command | T057 |
| `apps/cli/src/commands/orgs.command.ts` | Add orgs command | T058 |
| `apps/cli/src/commands/__tests__/orgs.command.test.ts` | Tests: add orgs command | T058 |
| `apps/cli/src/commands/call.command.ts` | Print raw call results | T059 |
| `apps/cli/src/commands/__tests__/call.command.test.ts` | Tests: print raw call results | T059 |
| `apps/cli/src/commands/doctor.command.ts` | Show server version in doctor | T060 |
| `apps/cli/src/commands/connect.command.ts` | Drop ok from connect JSON | T061 |
| `apps/cli/src/commands/setup.command.ts` | Drop ok from setup JSON | T062 |
| `apps/cli/src/commands/migrate.command.ts` | Drop ok from migrate JSON | T063 |
| `apps/cli/src/commands/push.command.ts` | Drop ok from push JSON | T064 |
| `apps/cli/src/commands/home.command.ts` | Use skills install from home | T065 |
| `apps/cli/src/commands/import.command.ts` | Delete the import command | T066 |

### 4. Docs

Brings user docs and the changelog in line with the shipped surface.

**Architecture:** Docs describe only shipped commands; CHANGELOG notes the breaking CLI/JSON changes and the re-login needed for user-bound keys.

| File | Planned change | Tasks |
| --- | --- | --- |
| `CHANGELOG.md` | Update CHANGELOG.md | T067 |
| `README.md` | Update README.md | T068 |
| `docs/features/cli.md` | Update docs/features/cli.md | T069 |
| `docs/features/connectors.md` | Update docs/features/connectors.md | T070 |
| `docs/features/skills.md` | Update docs/features/skills.md | T071 |

## Boundaries

| Concern | Owner |
| --- | --- |
| Principal resolution (session, user key, agent key) | `apps/api/src/modules/auth/middlewares/authenticate.ts` |
| Key ↔ user binding | key metadata written by `cli-auth.service.ts` |
| Secret redaction | sources routes, by `authMethod` |
| Config merge and validation | `source.service.ts` `updateSource` |
| Reconnect cooldown | `connection.service.ts` `listLiveTools` |
| CLI exit codes and error output | `apps/cli/src/index.ts` |
| CLI verb dispatch | `apps/cli/src/lib/noun.ts` |
| CLI HTTP | `callApi` in `toolway-api.service.ts` |

## Runtime flow

1. `toolway <noun> <verb>` -> `index.ts` -> `COMMANDS[noun]` -> `runNoun` -> verb.
2. The verb calls `callApi` with the stored key.
3. `authenticate.ts` verifies the key; with `metadata.userId` it loads the user and membership role and sets `user_key`.
4. The route runs the service; sources responses are redacted only for `api_key`.
5. The verb prints a table/detail, or the data with `--json`; errors bubble to `index.ts`, which prints them and sets the exit code.

## Data and state

- Key metadata `{ userId }` is the only new stored data. Keys issued before E3 have none and act as agent keys; re-run `toolway login` once.
- Source status/`updated_at` already exist; the cooldown reads them and stores nothing new.
- PATCH merges onto the stored config; `••••••` values keep stored secrets.

## Reliability and security

- A user key whose user or membership is gone is rejected with `FORBIDDEN` on the next request; role changes apply immediately.
- Agent keys keep redacted reads and `SESSION_REQUIRED` on account routes.
- An invalid merged config stores nothing and returns `INVALID_INPUT`.
- The cooldown bounds reconnect storms from search/list to one attempt per source per minute; explicit tests and connects still retry immediately.

## Topic index

- [api](topics/api.md)
- [cli](topics/cli.md)

## Constraints inherited from design

- [D1](../design/D1_cli_parity.md) R1–R8 and its parity matrix.
