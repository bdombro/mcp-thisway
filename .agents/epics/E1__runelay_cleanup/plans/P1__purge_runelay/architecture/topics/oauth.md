---
id: oauth
parent: null
requirements:
  - D1/R8
  - D1/R9
  - D1/R10
  - D1/R11
  - D1/R12
  - D1/R13
  - D1/R14
  - D1/R15
  - D1/R16
  - D1/R19
  - D1/R20
status: complete
---

# Direct OAuth

## Scope

Catalog/custom Google and MCP OAuth, callbackPath validation and preview, pending attempt state, callback dispatch, failures, and listener/route behavior.

## Decision

<a id="A1"></a>A1: Every connector OAuth path is direct.

Google/GitHub use user-owned provider credentials; remote MCP uses provider DCR/custom clients. No broker, relay fallback, hosted client metadata, auth.runelay.com request, or worker deployment remains.

<a id="A2"></a>A2: callbackPath uses one shared local-path contract.

The shared package owns the schema, effective default, and URL formatter. Server save/exchange and web preview import it. Empty means `/v1/oauth/callback`; valid custom local paths are permitted; protected or ambiguous paths are rejected. The field lives beside OAuth client settings.

<a id="A3"></a>A3: OAuth state is an opaque random attempt id backed by single-use persistence.

An attempt stores organization/source identity, sealed PKCE verifier, exact redirect URI, and creation time before navigation. Callback completion loads the attempt, verifies identity and exact pathname, and deletes it after success or terminal failure. Mutating source config cannot alter the exchange URI.

<a id="A4"></a>A4: One normal-origin dispatcher handles callback paths.

Hono order remains health and /v1 routes, /v1/* not-found, dynamic exact-path attempt dispatch, static assets, then SPA. Port 3118 and cross-port redirects are absent. Unknown or stale state falls through; a configured attempt on the wrong path fails; protected /v1 routes always win.

<a id="A5"></a>A5: OAuth cleanup and failures are terminal, explicit, and distinct.

The migration invalidates broker, relay, compatibility, token, and pending verifier state by deleting it and marking affected sources `needs_auth` with direct sign-in guidance. Local schema errors, provider rejection, unknown client, stale/missing state, mismatch, and exchange errors retain separate responses.

**✅ Decision status — complete**

**Design evidence**

- [D1/R13](../../design/D1_runelay_purge.md#R13) — callback validation and routing
- [D1/R14](../../design/D1_runelay_purge.md#R14) — exact redirect binding
- [F1/O1](../../design/feasibility/F1__oauth_callback_dispatch.md#O1) — dynamic exact-path dispatch beats SPA while protected routes win

**How it carries forward**

Shared schema/format tasks freeze the cross-boundary contract. Repository, provider, service, and route tasks own attempt lifecycle; app composition owns route order.

## Alternatives considered

A bounded route list fails arbitrary valid paths, as F1 proves. Encoding source names in state would allow cross-source completion and config drift. Reconstructing redirect URIs at callback would let edits change the exchange URI. Continuing relay fallback would preserve the hosted dependency E1 removes.

## Evidence

F1/O1 proves Hono can match an exact configured callback after protected routes and before the SPA. It does not prove token exchange or persistence; those are frozen in A3 and verified by implementation tests.

## Constraints and consequences

Provider callbacks require user-configured redirect URIs that match the shown preview. Unknown or stale attempts may reach the SPA but cannot consume a code. A terminal attempt is single-use; retries require a new login.

## Requirements covered

A1 covers R8/R10; A2 covers R9/R13/R19/R20; A3 covers R14; A4 covers R11/R12/R13; A5 covers R15/R16.

## Limitations and non-claims

F1 proves GET route dispatch, not provider registration semantics, static-file edge cases, or live provider acceptance. Provider smoke tests are not required by D1.

## Open items

None.
