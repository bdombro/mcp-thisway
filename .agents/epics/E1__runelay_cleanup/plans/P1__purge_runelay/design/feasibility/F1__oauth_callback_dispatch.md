# F1: Dynamic OAuth Callback Dispatch

## Study metadata

| Field | Value |
| --- | --- |
| ID | F1 |
| Status | verified |
| Outcome | proved |
| Requirements | D1/R13 |
| Evidence kind | experiment |
| Presentation | verified by user — approved dynamic exact-path dispatch |

## Scope

Determine whether Hono can support arbitrary validated connector callback paths
without allowing a callback handler to shadow API routes or forcing the SPA to
own OAuth callbacks. The result decides whether R13 uses a dynamic dispatcher or
a bounded list of exact routes.

## Outcomes

| ID | Outcome | Result |
| --- | --- | --- |
| [O1](#O1) | ✅ Configured callback paths beat the SPA while protected routes still win | `proved` |

### O1: Configured callback paths beat the SPA while protected routes still win

<a id="O1"></a>

#### Required outcome

A callback dispatcher registered after protected `/v1/*` routes and before the
SPA fallback must:

1. complete an exact configured callback path
2. fail a callback state whose configured path does not match the request
3. leave unknown/stale callback state to the normal fallback
4. preserve protected API route precedence
5. show why a bounded fixed-route list does not satisfy arbitrary
   `callbackPath` values

#### Acceptance conditions

The dynamic dispatcher handles `/oauth/provider/complete?state=custom-ok`;
`wrong-path` returns 409; protected `/v1/tools` still returns the API response;
unknown callback state and unrelated URLs reach the SPA; the bounded app does
not handle the custom path.

#### Method

The spike uses the installed workspace Hono version and an app with the same
route ordering as Toolway:

```text
health + /v1 routes
  -> /v1/* API not-found
  -> dynamic callback matcher
  -> SPA fallback
```

The dynamic matcher resolves a pending attempt by `state`, compares the request
pathname with the exact path stored on that attempt, and calls `next()` for
unknown state. A second app registers only bounded `/callback` and
`/v1/oauth/callback` routes.

Command:

```sh
NODE_PATH=$PWD/apps/api/node_modules \
  bun .agents/epics/E1__runelay_cleanup/plans/P1__purge_runelay/design/feasibility/oauth-routing-spike.ts
```

#### Evidence

```json
{"name":"dynamic configured callback beats SPA","status":200,"body":"oauth-complete:custom-ok"}
{"name":"dynamic unknown state falls through","status":200,"body":"spa"}
{"name":"dynamic wrong path fails","status":409,"body":"callback-path-mismatch"}
{"name":"dynamic protected API wins","status":200,"body":"api-tools"}
{"name":"dynamic unknown URL reaches SPA","status":200,"body":"spa"}
{"name":"bounded custom callback reaches SPA","status":200,"body":"spa"}
{"name":"bounded known callback handles","status":200,"body":"oauth-complete:custom-ok"}
```

The script exits successfully only when all seven outcomes exactly match.

#### Findings

Hono's `next()` behavior supports a dynamic OAuth dispatcher in the required
position. API routes registered before it retain precedence, so a configured
callback cannot shadow `/v1/*`. Unknown or stale state falls through instead of
being treated as a successful callback. The bounded route model works only for
its fixed paths; a custom path reaches the SPA, which is unsuitable for an
optional path input.

The production dispatcher should resolve a pending attempt from `state` rather
than scan connector configs on every callback request. Route collision remains a
save-time validation concern, not a request-order problem.

#### Result

✅ **Result: proved**

All acceptance conditions passed against Hono's current route composition.

#### Scope and limitations

This proves route precedence and fall-through behavior for GET callbacks. It
does not prove OAuth exchange semantics, `serveStatic` file existence behavior,
state-attempt storage, or collision validation. Those remain covered by R14,
R15, R16, and implementation tests.

## Overall result

Status: verified Outcome: proved

Use a dynamic exact-path callback dispatcher after protected API routes and
before static/SPA fallback.

## Recommendation

Proceed with the dynamic dispatcher and strict save-time callback-path collision
validation. Do not bound `callbackPath` to a fixed list unless a later real
Hono/serveStatic integration issue appears.

## Decision impact

R13 is now verified. Architecture may consume the route order and exact
state-attempt match as constraints. The study should reopen if the web fallback
moves, Hono routing behavior changes materially, or callback handling moves
outside the root app.

## Reusable artifacts

- `design/feasibility/oauth-routing-spike.ts`
- Exact command and seven expected cases above

## Invalidators

- Hono major-version change
- Moving dynamic callback matching before protected `/v1/*` routes
- Replacing Hono/SPA fallback routing
- Allowing arbitrary full redirect URLs instead of local paths

## Requirements satisfied

- D1/R13 — O1 proves dynamic custom callback routing while preserving protected
  route and SPA fallback behavior.
