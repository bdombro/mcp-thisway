# E1: Toolway rename and Runelay cleanup

Branch: `main`

Rename the product from mcp-thisway to toolway, remove Runelay identity and
hosted infrastructure, and replace brokered OAuth with direct provider OAuth.

## Vision

After this epic, runtime/config/docs/package searches find neither Runelay
identity nor the old mcp-thisway product name. This includes CLI and package
names, environment variables, user data paths, database/KDF labels, broker/relay
code, launchd/service identity, GitHub/release references, visible UI copy, and
browser state. MCP remains the protocol and transport name where it describes
an actual MCP concept; it is not renamed to toolway.

## Rules

- Purge rather than preserve backward compatibility. Use only the one-time file/key cleanup needed for data this machine actually keeps.
- Use one one-shot migrator for local state and configuration: old values become toolway values, with no permanent `MCP_THISWAY_*`, old CLI, old database, or old KDF fallbacks.
- Remove `auth.runelay.com`, broker/relay/CIMD behavior, broker-owned OAuth
  credentials, and `apps/oauth-broker`.
- Package, CI, release, screenshot, and deployment files are in scope where they own the old mcp-thisway or Runelay product identity.
- No installed catalog connector data needs preservation or provider-by-provider remediation.
- Keep existing non-OAuth URL patterns. Replace Claude compatibility with an
  optional connector `callbackPath`; direct OAuth keeps `/v1/oauth/callback` by
  default.

## Plans

| ID | Plan | Status |
| --- | --- | --- |
| P1 | [Rename to toolway and purge Runelay](plans/P1__purge_runelay/README.md) | design (accepted requirements, open decisions) |

## Delivery dependency

E1 completes before E3. The single plan combines the rename, local-state
migration, Runelay cleanup, hosted OAuth removal, and callback configuration.
