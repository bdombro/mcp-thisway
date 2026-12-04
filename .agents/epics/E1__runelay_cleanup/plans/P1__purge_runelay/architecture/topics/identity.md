---
id: identity
parent: null
requirements:
  - D1/R1
  - D1/R2
  - D1/R3
  - D1/R4
  - D1/R5
  - D1/R6
  - D1/R7
  - D1/R17
  - D1/R18
status: complete
---

# Identity, local state, and delivery

## Scope

The product, repository, runtime, local storage, generated assets, release links, and one-time local migration. OAuth routing is owned by [oauth](oauth.md).

## Decision

<a id="A1"></a>A1: Toolway is the only product-owned executable, package, env, path, URL, storage, and visible identity.

Rename concrete files mechanically and move exact product-named paths as frozen atomic operations. Keep MCP names wherever they identify the protocol.

<a id="A2"></a>A2: A one-shot explicit migrator is the only reader of legacy local state.

It backs up database sidecars, preflights all ciphertext, rewrites one transaction with the new KDF/HMAC labels, recomputes hashes, renames closed database files, copies CLI config, writes equivalent TOOLWAY env values with the same secret, and is then removed. Failure leaves the original database readable.

<a id="A3"></a>A3: The rename never translates protocol semantics.

`mcp`, `kind: "mcp"`, `/v1/mcp`, MCP SDK classes, and prose naming the Model Context Protocol remain unchanged. Automated search must distinguish protocol occurrences from product-owned names.

<a id="A4"></a>A4: Dashboard fonts and connector icons are build-time local assets.

Inter is served from the public font directory and each used Simple Icons slug has an explicitly owned SVG. The UI retains its monogram fallback and light/dark treatment without runtime third-party CDN requests.

<a id="A5"></a>A5: Inherited ownership surfaces use Toolway links and bdombro sponsorship.

Release checks target `bdombro/toolway`; docs, legal contacts, issue routes, visible copy, and generated screenshots carry Toolway identity. Existing provider endpoints and MIT terms remain.

<a id="A6"></a>A6: Obsolete audit and hosted-brand owners are deleted only after replacement evidence exists.

Broker assets, completed audit text, and obsolete banner files have dedicated deletion tasks. No replacement wrapper or hidden compatibility reader preserves their runtime behavior.

**✅ Decision status — complete**

**Design evidence**

- [D1/R1](../../design/D1_runelay_purge.md#R1) — one-time state preservation
- [D1/R2](../../design/D1_runelay_purge.md#R2) — complete product rename
- [D1/R17](../../design/D1_runelay_purge.md#R17) — self-hosted assets
- [D1/R18](../../design/D1_runelay_purge.md#R18) — audit deletion

**How it carries forward**

Frozen task checks own every concrete file, the package/lock rename and executable moves are the only atomic bundles, and the migration receipt is required before old-key code is absent.

## Alternatives considered

Permanent aliases would lower migration risk but violate the pre-release no-backward-compat rule and leave old names discoverable. A startup migration would be easier to trigger but could mutate storage unexpectedly; the explicit command is reviewable and fails before runtime use. Runtime icon/font requests avoid packaging work but violate self-hosting and leave visible UI dependent on third parties.

## Evidence

D1's exhaustive inventory defines the old-name files, and R1 identifies every encrypted persistence owner. No separate study was required because the package refactor and centralized encrypted-write inventory are directly inspectable.

## Constraints and consequences

The current machine must run the migrator exactly once before the renamed service starts. Package resolution, executable moves, and generated lock state are indivisible; ordinary dependents remain single-file tasks. Historical audit artifacts may mention old identity only while the plan is active.

## Requirements covered

A1/A3 cover R2; A2 covers R1 and R15's obsolete state cleanup; A4 covers R17; A5 covers R3-R7; A6 covers R7/R18 and deletion ownership.

## Limitations and non-claims

The migration does not preserve installed catalog connector state that does not exist on this machine. It does not make third-party provider APIs offline or redesign unrelated URLs.

## Open items

None.
