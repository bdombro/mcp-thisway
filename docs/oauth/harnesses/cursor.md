# Cursor: OAuth for remote MCP

This page explains how Cursor signs in to a remote MCP server when it connects directly, using Figma as the example. It also explains why a working Cursor connection doesn't carry over when you connect through mcp-thisway.

The key difference is where the browser sends the authorization code after sign-in. In the Figma flow below, it goes to an HTTPS endpoint hosted by Cursor. When mcp-thisway connects to Figma instead, the gateway starts its own sign-in and needs a callback that Figma accepts for its OAuth client registration.

## Figma sign-in from Cursor

Cursor sent these parameters when it opened the Figma authorization page:

| Field | Observed value |
| --- | --- |
| Authorization endpoint | `https://www.figma.com/oauth/mcp` |
| Response type | `code` |
| Client ID | `2oOO0H8c2gn1FqU5Cn4Sh2` |
| Redirect URI | `https://www.cursor.com/agents/mcp/oauth/callback` |
| PKCE method | `S256` |
| Scope | `mcp:connect` |
| Resource | `https://mcp.figma.com/mcp` |

The request also included a PKCE challenge and OAuth state specific to that sign-in attempt. The client ID above is the one observed for this integration, not a general-purpose Cursor client ID.

## What this means for mcp-thisway

Copying the client ID does not make that callback usable by the gateway. Figma sends the code to Cursor's HTTPS endpoint, and exchanging it requires the verifier from the client that started the flow. Changing the redirect URI only works if Figma accepts it for that client registration.

Unlike the localhost callback used in Claude compatibility mode, Cursor's callback is on `www.cursor.com`. A hosts-file or DNS override changes where the browser connects, but the browser still requires a valid TLS certificate for `www.cursor.com`. It also does not give the gateway Cursor's verifier or state, and a hostname override can disrupt unrelated traffic to the same host.

For a gateway connection, start a separate sign-in. The [Claude Code notes](claude.md#what-the-figma-tests-showed) cover the Figma loopback tests; they don't establish that Cursor's client ID works with loopback redirects.
