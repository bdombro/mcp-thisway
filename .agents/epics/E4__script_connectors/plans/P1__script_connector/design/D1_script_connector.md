<!-- Rule: This is a technical contract design spec. Define required capabilities, interfaces, invariants, compatibility, and observable failure behavior. Name existing files, entry points, or modules when they ground the change; leave new file layouts, repository structure, and task breakdown to architecture. Link to numbered UI/TUI requirements rather than duplicating UI flows. -->
<!-- Rule: Save as D<n>_<underscored_title>.md; allocate the next unused document ID across the plan. Keep the ID and filename stable. -->
<!-- Rule: Keep this section order: Overview -> Current System -> Non-Goals -> Tech Previews -> Requirements -> Proposed Requirements (draft only) -> Suggested Requirements (draft only) -> Supporting Material -> Open Questions (draft only). Preserve these rule comments. -->

# D1: Script Connector Technical Design

<!-- Rule: Follow docs/document-authoring.md for presentation, richness, pruning, and review. -->

## Overview

<!-- Rule: In 2-4 sentences, describe the technical capability, upstream UI/product driver, and externally observable boundaries. Link to the UI spec if one exists. -->
<!-- Rule: State why this work is happening now, what pain or risk it addresses, and what changes after it succeeds. Then name the actors, inputs, outputs, environments, and preserved behavior. A reader should not need chat history to understand the design. -->

A new `script` connector kind runs a CLI or a pasted script once per tool call and returns its output as the tool result. The owner declares each tool: a name, a description, a JSON Schema for its input, and the subcommand it runs. Input fields map to CLI args by conventions in the schema. This is backend only. Connectors are created through `POST /v1/sources` (and the CLI once [E3](../../../../E3__http_api_cli_parity/README.md) lands); the dashboard form is a later plan.

The trigger is gws. It covers far more of Google Workspace than the built-in Google connectors do. Today it needs a patched wrapper for multiple profiles, and none of its calls are in the activity log. After this ships, each gws profile is its own connector with its own `env`. Agents reach its tools over MCP, `toolway call`, or HTTP, and every call is logged. The same works for gh, kubectl, or an org-specific script in any language with a shebang.

Existing kinds (`mcp`, `stdio`, `openapi`, `google`) don't change.

**Design Feasibility: ⬜ open**

## Current System

<!-- Rule: Record current capabilities, constraints, known failure modes, data/config contracts, and source evidence as a short system narrative. Use a table only for a concrete inventory. Use links and concrete paths where they are binding inputs. -->

A source's `config` is a Zod discriminated union on `kind` in [source.schema.ts](../../../../../../packages/shared/src/sources/source.schema.ts): `mcp`, `stdio` (`command`, `args`, `env`), `openapi`, and `google`. The whole config is stored sealed with `MCP_THISWAY_SECRET`. For API-key callers, [redact-config.ts](../../../../../../apps/api/src/modules/sources/utils/redact-config.ts) masks secret maps in source views: stdio `env` values show as `••••••`. Dashboard sessions see the full config.

[connection.service.ts](../../../../../../apps/api/src/modules/connectors/services/connection.service.ts) `open()` dispatches on `kind` and returns a `Connection` (`tools: Tool[]`, `close()`) from [connector.types.ts](../../../../../../apps/api/src/modules/connectors/types/connector.types.ts). Each `Tool` has `name`, `source`, `description`, `inputSchema` and `call(args) => Result<unknown>`. Gateway and REST calls go through `callTrackedTool` ([tool-call.service.ts](../../../../../../apps/api/src/modules/gateway/services/tool-call.service.ts)), which records the call in activity no matter the kind.

`stdio` speaks MCP: [mcp.client.ts](../../../../../../apps/api/src/modules/connectors/clients/mcp.client.ts) `connectStdio` starts one long-lived process with `StdioClientTransport`. Its env is `PATH` and `HOME` from the server plus `config.env`. Tools come from the server's `tools/list`.

Data dir: `MCP_THISWAY_DATA` (default `./data`, gitignored) holds the SQLite database.

## Non-Goals

<!-- Rule: Explain technical changes, migrations, or abstractions explicitly out of scope. Use short paragraphs organized by concern, plus a table only when rows need different reasons. -->

**Dashboard UI.** There's no create/edit form in this plan. The existing sources list and detail pages show a `script` source the way they'd show any unknown kind; a proper form is a follow-up plan.

**Generating tools from `--help`.** It's fragile across CLIs. Tools are declared explicitly.

**Constraints on what scripts can do.** Scripts run as the server user with the server's filesystem access, with no sandbox, allowlist or extra permission gate. The connector stays as flexible as possible until constraints prove they're worth it.

**Bundled skills.** Shipping a connector's skills with it (e.g. gws's) is a separate connector-bundles plan. See [Open Questions](#bundled-skills-scope).

## Tech Previews

<!-- Rule: Tech Previews are the technical counterpart to Visual Previews: make the end-state change immediately visualizable before the reader enters the R<n> ledger. Lead with:
1. A Change preview: 2-4 ordered logical slices (likely PR boundaries), each with what changes and why, a short architecture/ownership paragraph, known existing seams/files touched (mark new paths TBD; do not freeze new layouts here), and any open decision that bites on that slice.
2. A concrete happy-path and failure trace: one real request, job, or command walked end-to-end across boundaries (caller -> state/lock -> external call -> response/failure).
Add compact payload/schema/route snippets only where they disambiguate a boundary—do not stop at disembodied types. State which R<n> each preview supports and what remains illustrative or unfrozen. Never link Tech Previews to feasibility studies; keep evidence links in each requirement's Feasibility block. -->

### Change preview

Review order: **1. Config kind -> 2. Runner and argv mapping**

#### 1. Config kind (supports RP1, RP4)

Adds `script` to the source config union and redacts its `env` like stdio. Once this slice lands, a script source can be stored and listed but not called yet.

**Architecture:** the schema lives in shared, so the web and CLI see the type without new code. Redaction stays in the sources module.

| Existing seam or candidate area | Planned change |
| --- | --- |
| `packages/shared/src/sources/source.schema.ts` | Add `scriptConfigSchema` to `sourceConfigSchema` |
| `apps/api/src/modules/sources/utils/redact-config.ts` | Hide `script.env` values |

#### 2. Runner and argv mapping (supports RP2, RP3, RP5, RP6)

A new connector client returns a `Connection` built from the declared tools without starting a process. Each `call` builds argv from the input, makes sure the cached script file exists, starts the process, and turns its output into a `Result` ([output](#output)).

**Architecture:** the connectors module owns the runner and the script cache. The cache path is derived from the data dir, organization, source and script hash; nothing about it goes in the DB. `callTrackedTool` logs the call unchanged.

| Existing seam or candidate area | Planned change |
| --- | --- |
| `apps/api/src/modules/connectors/services/connection.service.ts` | `open()` dispatches `script` to the new client |
| New script client, argv mapper, and cache (paths TBD) | Run, map, and cache; covered by unit tests |

Open: the argv convention details ([argv](#argv-mapping)) and how output becomes the result ([output](#output)).

### End-to-end trace (supports RP2, RP5, RP6)

```text
agent -> MCP tools/call "gws_work.gmail_triage" {max: 5}
  -> gateway resolves source gws_work (kind script) -> callTrackedTool
  -> argv = [command, "gmail", "+triage", "--max", "5"]
  -> spawn /opt/homebrew/bin/gws with PATH, HOME + {GWS_CONFIG_DIR: ~/.config/gws-work}
  -> process exits -> output becomes the tool result (see Open Questions)
  -> activity row {source: gws_work, tool: gmail_triage, ok, durationMs}

first call after a script edit (script-based source):
  -> spawn {data}/scripts/{org}/{source}/{sha12} -> ENOENT
  -> write temp file, chmod 0755, rename into place -> spawn again
```

The gws flags are illustrative. The `{data}/scripts/...` layout is unfrozen; only the derivation rule in [RP2](#RP2) is binding.

## Requirements

<!-- Highest requirement ID: R0 -->
<!-- Rule: Give each independently verifiable contract, invariant, or boundary its own heading: `### R<n>: Short title`. The anchor follows the heading. -->
<!-- Rule: Assign new IDs above the marker and update it. After the first outside citation or implementation handoff, never renumber or reuse IDs. Delete dropped requirements without lowering the marker. -->
<!-- Rule: A requirement may span multiple paragraphs, examples, tables, and fenced blocks. Use lists only for genuinely independent checks. Do not compress unrelated outcomes into one sentence. Every requirement has a normative Requirement block and a concrete Acceptance block. -->

<!-- Rule: Keep each requirement's stable heading and local Feasibility block. Do not duplicate a second requirement/status index. -->

None accepted yet. See [Proposed Requirements](#proposed-requirements).

Status key: ⬜ open · 🛑 blocked · ✅ verified

## Proposed Requirements

<!-- Rule: Requirements hold only items the user accepted in this doc. Put scope the user directed in chat or the prompt here as RP items (a new epic starts here): intent and why in one or two sentences, no Acceptance or Feasibility. On acceptance, move to the next R ID with the full requirement shape; on decline, delete. Never reuse RP IDs. Remove this section once empty; it blocks the design gate. -->
<!-- Highest proposed ID: RP6 -->

### RP1: `script` config kind

<a id="RP1"></a>

Add a `script` source kind that holds a pasted script, a binary path, or both, plus env vars and declared tools, each with a JSON Schema input. This lets any CLI or shebang script become a connector without writing an MCP server. Draft detail: [RP1 contract](#rp1-contract).

### RP2: Script cache file

<a id="RP2"></a>

Keep the script in the DB and run it from a cached, executable file in the app data dir whose path is derived, not stored; try to run first and create the file only if it's missing. Backups carry the script and the common path costs one spawn. Draft detail: [RP2 contract](#rp2-contract).

### RP3: Invocation forms

<a id="RP3"></a>

Run a cached script by its shebang, a script through a given interpreter (e.g. `/opt/homebrew/bin/python`), or a bare binary such as gws, so any language or existing CLI works. Draft detail: [RP3 contract](#rp3-contract).

### RP4: Environment and secrecy

<a id="RP4"></a>

Each source sets its own env vars on top of the server's `PATH` and `HOME`, kept secret like stdio `env`. This is what makes per-profile gws connectors possible. Draft detail: [RP4 contract](#rp4-contract).

### RP5: Input to argv mapping

<a id="RP5"></a>

Map tool input to CLI args through conventions in the input JSON Schema, so declared tools call real CLIs without per-tool templates. Draft detail: [RP5 contract](#rp5-contract).

### RP6: Connect and tool listing

<a id="RP6"></a>

Script tools show up and are logged like any other tools over MCP, `toolway call` and HTTP, without starting a process to list them. Draft detail: [RP6 contract](#rp6-contract).

## Supporting Material

<!-- Rule: Keep rich detail that applies to multiple requirements here rather than expanding the requirement ledger. Every row or example should identify the R<n> requirements it supports. -->

### Draft contracts

Working detail behind each RP item. It becomes the Requirement, Contract and Acceptance blocks when the item is accepted.

#### RP1 contract

<a id="rp1-contract"></a>

`sourceConfigSchema` accepts `kind: "script"` with the shape below. A config needs at least one of `script` or `command`. Tool names are unique within the source.

**Contract**

```ts
const scriptConfigSchema = z.object({
  kind: z.literal("script"),
  /** Script body; its shebang picks the language unless `command` is set. */
  script: z.string().min(1).optional(),
  /** Binary to run; with `script`, it's the interpreter and receives the script path first. */
  command: z.string().min(1).optional(),
  /** Extra env vars on top of the server's PATH and HOME. */
  env: z.record(z.string(), z.string()).default({}),
  tools: z.array(z.object({
    /** Tool name agents see, scoped to this source. */
    name: z.string().min(1),
    /** What the tool does, shown to agents. */
    description: z.string().default(""),
    /** JSON Schema for the tool input; properties map to argv per RP5. */
    inputSchema: z.record(z.string(), z.unknown()).default({ type: "object", properties: {} }),
    /** Fixed leading args, e.g. a subcommand: ["gmail", "+triage"]. */
    argv: z.array(z.string()).default([]),
  })).min(1),
}).refine((c) => c.script || c.command, "Send script, command, or both");
```

**Examples**

```json
{ "name": "gws_work", "config": { "kind": "script", "command": "/opt/homebrew/bin/gws",
  "env": { "GWS_CONFIG_DIR": "/Users/me/.config/gws-work" },
  "tools": [{ "name": "gmail_triage", "description": "Unread inbox summary",
    "argv": ["gmail", "+triage"],
    "inputSchema": { "type": "object", "properties": { "max": { "type": "integer" } } } }] } }
```

```json
{ "name": "standup", "config": { "kind": "script",
  "script": "#!/usr/bin/env python3\nimport sys\nprint(f'standup for {sys.argv[2]}')",
  "tools": [{ "name": "draft", "inputSchema": { "type": "object", "properties": { "team": { "type": "string" } } } }] } }
```

**Failure behavior**

| Input | Response |
| --- | --- |
| Neither `script` nor `command` | `INVALID_INPUT` "Send script, command, or both" |
| `tools` empty or a duplicate tool name | `INVALID_INPUT` naming the problem |

**Acceptance (draft)**

Schema tests: both examples parse; each failure row is rejected with its message; `env` defaults to `{}` and `argv` to `[]`.

#### RP2 contract

<a id="rp2-contract"></a>

When `script` is set, the runner executes it from a file whose path is derived, never stored: `{MCP_THISWAY_DATA}/scripts/{organizationId}/{sourceName}/{sha256(script)[0..12]}`. The runner starts the process right away. Only if that fails with `ENOENT` does it write the file (temp file, `chmod 0755`, atomic rename) and start it again once.

**Examples**

```text
first call:      spawn …/a1b2c3d4e5f6 -> ENOENT -> write + chmod + rename -> spawn -> ok
later calls:     spawn …/a1b2c3d4e5f6 -> ok (no file IO)
after edit:      hash changes -> new file name -> old body can never run
server data dir wiped: next call recreates the file from the DB
```

**Failure behavior**

If the write fails (permissions, disk full), the call fails `TOOL_FAILED` with the filesystem error. If the second start also fails, its error comes back as is; there's no third try.

**Acceptance (draft)**

Tests against a temp data dir: the first call creates the file in mode 0755 and runs it; a second call does no write; editing the script runs the new body; deleting the file mid-life recreates it; two concurrent first calls both succeed.

**Why**

The DB stays the source of truth, so backups and restores carry the script. The common path (file already there) costs one `spawn`.

#### RP3 contract

<a id="rp3-contract"></a>

The executable and its leading args depend on which fields are set:

| `script` | `command` | Runs |
| --- | --- | --- |
| set | unset | `{cachedScript} {toolArgv…} {mappedArgs…}` (shebang picks the interpreter) |
| set | set | `{command} {cachedScript} {toolArgv…} {mappedArgs…}` (e.g. `/opt/homebrew/bin/python`) |
| unset | set | `{command} {toolArgv…} {mappedArgs…}` (wraps a binary like gws) |

Processes start with an argv array and no shell, so input values are never parsed by a shell.

**Acceptance (draft)**

Runner tests cover each row with a fixture that echoes its argv. A value like `$(touch x); rm -rf` arrives as one literal argument.

#### RP4 contract

<a id="rp4-contract"></a>

The process env is `PATH` and `HOME` from the server, overlaid by `config.env`, the same as stdio. `config.env` values are sealed at rest with the rest of the config and show as `••••••` to API-key callers, the same as stdio `env`. The `script` body and `command` are not redacted.

**Acceptance (draft)**

A fixture that prints its env sees exactly `PATH`, `HOME` and the configured keys. `GET /v1/sources/:name` with an API key returns masked `env` values and the full `script`.

#### RP5 contract

<a id="rp5-contract"></a>

After the tool's fixed `argv`, the runner turns tool input into args using the tool's `inputSchema`:

| Property | Becomes |
| --- | --- |
| `x-position: n` | Positional arg, ordered by `n`, placed before the flags |
| string, number, or integer | `--{name} {value}` |
| boolean `true` | `--{name}` |
| boolean `false` or missing | nothing |
| array | `--{name} {item}` once per item |
| object | `--{name} {JSON.stringify(value)}` |
| `x-flag: "-m"` | Uses that flag instead of `--{name}` |
| `x-argv: false` | Left out of argv |

Flags follow the schema's property order. Input keys that aren't in the schema are left out of argv.

**Examples**

```text
argv ["gmail","+triage"], schema {query:{x-position:1}, max:{type:integer}, unread:{type:boolean}, label:{type:array}}
input {query:"from:boss", max:5, unread:true, label:["a","b"]}
-> gmail +triage from:boss --max 5 --unread --label a --label b
```

**Acceptance (draft)**

Mapper unit tests for every table row and the example, plus: a missing positional produces nothing (not an empty string), and positionals keep their `x-position` order regardless of property order.

#### RP6 contract

<a id="rp6-contract"></a>

Connecting a `script` source starts no process. It returns the declared tools with their `description` and `inputSchema`, and the source becomes `ok`. Tools show up in `GET /v1/sources/:name/tools`, `GET /v1/tools`, the MCP gateway, and `toolway call` like any other tools, and calls are logged through `callTrackedTool`.

**Acceptance (draft)**

Integration test: create a script source, list its tools via REST, call one via `POST /v1/sources/:name/tools/:tool/call`, and see one activity row with `ok: true`.

### Why a new kind instead of extending `stdio` (RP1, RP6)

`stdio` is one long-lived process that speaks MCP, and its tools come from the server. `script` runs one process per call, speaks no protocol, and its tools are declared up front. Folding both into `stdio` would put a mode switch on every field (`args` vs `tools`, connect-time spawn vs call-time spawn) and make the redaction and policy code branch on it anyway. A separate kind keeps each client simple. They share only the env base ([RP4](#RP4)).

### gws multi-profile walkthrough (RP1, RP4)

1. Create `gws_work` with `command: /opt/homebrew/bin/gws`, `env.GWS_CONFIG_DIR` set to the work profile, and the tools you use.
2. Create `gws_personal` with the same config and `env.GWS_CONFIG_DIR` set to the personal profile.
3. Agents see `gws_work.gmail_triage` and `gws_personal.gmail_triage`; the activity log shows which profile each call hit.

That replaces the patched gws wrapper.

## Open Questions

<!-- Rule: Describe unresolved technical decisions as titled subsections while in draft: question, why it matters, options, and evidence needed. Fold resolutions into Requirements or Non-Goals and remove this section once empty. -->

### argv mapping

<a id="argv-mapping"></a>

[RP5](#RP5) proposes fixed per-tool `argv` plus schema conventions (`x-position`, `x-flag`, `x-argv`). An alternative is a per-tool argv template with `{{name}}` placeholders, which handles odd CLIs (flags with `=`, flags in the middle). Recommendation: ship the conventions and add `x-flag: "--max="` style joining only when a real CLI needs it. Also open: should `--{name}` convert snake_case to kebab-case (`max_results` -> `--max-results`)? Recommendation: no conversion; use `x-flag` when it matters.

### Output

<a id="output"></a>

How does a finished process become the tool result, and what counts as an error? Proposal: on exit 0 the result is stdout, parsed as JSON when the whole output is valid JSON and returned as text otherwise; a non-zero exit fails `TOOL_FAILED` with the tail of stderr. Also open: whether calls get a timeout, and whether the full input should also go to stdin as JSON for scripts that would rather read it whole.

### Bundled skills scope

<a id="bundled-skills-scope"></a>

Should P1 include attaching skills to a connector (gws's own skills, org-specific how-tos), or should that be its own plan in E4? Recommendation: its own plan. It touches the skills module and the CLI's `pull`, not the runner.
