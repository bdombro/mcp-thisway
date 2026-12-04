---
id: cli
parent: null
requirements:
  - D1/R1
  - D1/R2
  - D1/R3
  - D1/R4
  - D1/R5
  - D1/R6
status: complete
---

# CLI noun/verb surface

## Scope

The `toolway` command grammar, output and error contract, shared CLI helpers, and every noun command file. Server routes and auth semantics are owned by [api](api.md).

## Decision

<a id="A1"></a>A1: Admin commands use `toolway <noun> <verb>` with one command file per plural noun dispatched through `lib/noun.ts`.

`runNoun(noun, verbs, args)` maps the first arg to a verb handler, prints the noun's usage to stderr and returns a `USAGE` error for a missing or unknown verb, and forwards the remaining args. Nouns: `tools`, `sources`, `activity`, `memories`, `skills`, `catalog`, `context`, `keys`, `orgs`. Each command file exports one `CommandRunner` registered in `commands.constants.ts`.

<a id="A2"></a>A2: `--json` prints only the data payload on success and `{"error":{"code","message"}}` on failure; exit codes are 0, 1, and 2.

`index.ts` owns the failure envelope and exit code: `USAGE` exits 2, every other error exits 1. Unknown top-level commands report `USAGE`. Human error text always goes to stderr. Commands never print `ok` fields.

<a id="A3"></a>A3: Human output uses one `lib/table.ts` renderer.

`renderTable(columns, rows)` pads plain-text columns, truncates to terminal width when stdout is a TTY, and prints a dim "No results." line for empty lists. Detail views (`get`) print `key: value` lines through the same module.

<a id="A4"></a>A4: The API client supports PATCH and returns typed `Result` payloads.

`requestApi` accepts `"PATCH"` and `authed` is exported as `callApi<T>(connection, method, path, body?)`; noun commands call `callApi` with `resolveConnection()` instead of building fetches. Existing named helpers stay (`migrate` still uses `pushSources`).

<a id="A5"></a>A5: Destructive verbs confirm on a TTY unless `--yes`.

`rm` (and `keys rm`, `orgs rm`) call `confirm` only when stdin and stdout are TTYs and `--yes` is absent; a declined prompt exits 1 with "Cancelled.".

<a id="A6"></a>A6: Help lists every command and noun group from `cli.constants.ts`.

`COMMAND_GROUPS`/`COMMAND_GUIDE` gain the nine nouns with their verbs; `COMMAND_ICONS` gains an icon per noun.

<a id="A7"></a>A7: Command aliases are removed.

`COMMAND_ALIASES` and alias expansion in `commands.constants.ts` are deleted; only primary names dispatch.

<a id="A8"></a>A8: `skills add` becomes `skills install`.

`skills install <github-url|path>` keeps the GitHub discover and local upload behavior; `home.command.ts` calls the new verb.

<a id="A9"></a>A9: `import` folds into `sources add`.

`sources add <name> --file <path>|-` posts one source; a file containing `mcpServers` posts to `/v1/sources/import`; `--url <url>` runs `/detect-auth` and then creates the source. `import.command.ts` is deleted; `sources add` reuses `pushSources` for `mcpServers` input.

<a id="A10"></a>A10: `call --json` prints the raw tool result.

The `{ok,result}` wrapper is dropped; errors follow A2.

<a id="A11"></a>A11: Existing JSON reports drop `ok`.

`doctor`, `connect`, `setup`, `migrate`, and `push` print their report objects without `ok`; failure is signalled by the exit code. `JsonFailure` becomes `{error:{code,message}}`.

**✅ Decision status — complete**

**Design evidence**

- [D1/R1](../../design/D1_cli_parity.md#R1) — grammar, confirmation, no aliases, help
- [D1/R2](../../design/D1_cli_parity.md#R2) — output and exit codes
- [D1/R3](../../design/D1_cli_parity.md#R3) — tools, sources read, activity
- [D1/R4](../../design/D1_cli_parity.md#R4) — source writes
- [D1/R5](../../design/D1_cli_parity.md#R5) — memories, skills, catalog, context
- [D1/R6](../../design/D1_cli_parity.md#R6) — keys, orgs, doctor version

**How it carries forward**

Foundation helpers land in Phase 1 with the API; noun command files land in Phase 2 against frozen helpers and routes.

## Alternatives considered

- A CLI framework (commander, citty): rejected; the existing hand-rolled dispatcher is small and already owns help and banners.
- Verb-first grammar (`toolway list sources`): rejected by R1.
- Keeping `import` as a separate command: rejected; it duplicates `sources add`.

## Evidence

- Commands already return `Result<null>` and `index.ts` already centralizes error reporting.
- CLI tests spawn `bun src/index.ts` against a stub `Bun.serve`, which covers argv parsing, stdout, stderr, and exit codes end to end.

## Constraints and consequences

- Scripts depending on `{ok:...}` JSON or aliases break; acceptable pre-release.
- Each noun file stays self-contained; shared helpers are only `noun`, `table`, `json-output`, and the API client.

## Requirements covered

D1/R1, D1/R2, D1/R3, D1/R4, D1/R5, D1/R6.

## Limitations and non-claims

- No shell completion.
- No interactive editors; `edit` reads `--file` or stdin.

## Open items

- None.
