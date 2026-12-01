# OAuth for remote MCP

## Connecting through mcp-thisway

When Claude Code or Cursor connects directly to Figma, the harness handles Figma sign-in. When it connects through mcp-thisway, the gateway handles Figma sign-in. A working direct connection doesn't sign the gateway in, and `mcp-thisway login` only signs the CLI into the gateway.

1. Add the remote MCP URL as an HTTP connector and try **Sign in**.
2. If the provider requires a particular OAuth registration, expand **Use my own OAuth client**. Enter the client ID, its matching secret if required, and any scopes the provider specifies.
3. Use the callback URI the provider accepts for that registration. The normal URI is `<PUBLIC_URL>/v1/oauth/callback`. **Claude client compat** uses `http://localhost:3118/callback` instead. It changes the redirect URI, not the client ID or secret. The callback requires a signed-in gateway browser session.

## Where sign-in can fail

| What you see | What to check |
| --- | --- |
| `Invalid redirect URI` on the provider page | Compare the requested URI with what the provider accepts for that client ID. Check scheme, hostname, port, and path. Some providers accept more than one loopback port; that doesn't mean they accept another path. |
| Browser can't open the callback | Make sure a listener is reachable on the browser's machine at the requested loopback port. `localhost` means the browser's machine, not a remote gateway host. |
| The callback receives a code, but the token exchange says `Client secret is required` | The provider accepted the redirect but rejected client authentication. Use the matching client secret for that registration; the client ID and PKCE challenge can't substitute for it. |

The client ID is public. The secret, when required, is used at the token endpoint, not in the authorization URL. Start a fresh sign-in rather than reusing a captured URL: the client that starts the flow holds the matching PKCE verifier. Keep secrets and tokens out of workspace configs, docs, and command arguments.

See [harnesses](harnesses/README.md) for what we've observed when agents connect directly.
