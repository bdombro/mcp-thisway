# Claude Code: OAuth for remote MCP

This page explains how Claude Code signs in directly to a remote MCP server, using Figma as the example. It covers how Claude Code chooses a local callback port, registers an OAuth client, and stores credentials. It does not cover signing in to a Claude account.

When you connect through mcp-thisway instead, the gateway starts its own sign-in. **Claude client compat** gives the gateway a Claude-style loopback callback, but it doesn't reuse Claude Code's sign-in or supply its client credentials. Figma can accept the callback and still reject the token exchange if the client secret is missing.

These notes are based on the Claude Code VS Code extension 2.1.332 on macOS, which delegates MCP OAuth to its bundled `claude` executable.

## Figma sign-in from Claude Code

For this server:

```json
{
  "type": "http",
  "url": "https://mcp.figma.com/mcp"
}
```

Claude Code opened an authorization request with this shape:

| Field | Observed behavior |
| --- | --- |
| Authorization endpoint | `https://www.figma.com/oauth/mcp` |
| Response type | `code` |
| Client ID | `UI60NULfvegZKLStp2cP2g` |
| Redirect URI | `http://localhost:55347/callback` |
| PKCE method | `S256` |
| Scope | `mcp:connect` |
| Resource | `https://mcp.figma.com/mcp` |

Two attempts reused port `55347` with fresh state and PKCE challenges. The saved registration had that redirect URI and a client secret. The client ID wasn't found in the installed bundle; it's an observed registration, not a built-in ID for Figma.

### What the Figma tests showed

- With the same client ID, `mcp-remote` received an authorization code at `http://localhost:55348/callback`. The token exchange failed with `Client secret is required`. This confirms Figma accepted another loopback port at the authorization step, not that sign-in completed on that port.
- Figma rejected the gateway's default `http://localhost:4312/v1/oauth/callback`. The user reported success after the Claude-compatible setup was suggested, but didn't confirm the exact callback URI used in the successful exchange. We didn't run a path-only comparison.

For setup and error diagnosis, see [OAuth for remote MCP](../README.md).

## Port selection

If the caller supplies a redirect URI, Claude Code uses it and skips its own loopback listener. The VS Code extension did not supply one for the observed flow. Otherwise, Claude Code chooses a port in this order:

1. The server's `oauth.callbackPort` (`--callback-port` in the CLI).
2. `MCP_OAUTH_CALLBACK_PORT`.
3. The port in the saved client registration's loopback redirect URI, if it can bind it.
4. A random available port in `49152–65535` on macOS/Linux or `39152–49151` on Windows, with up to 100 attempts.
5. Port `3118`, if free.
6. An OS-assigned available port.

Claude Code advertises `http://localhost:<port>/callback` and binds its listener to `127.0.0.1`. It closes the listener after the callback, cancellation, or a five-minute timeout. Reusing the saved redirect URI doesn't require leaving the listener running. The gateway's compatibility mode fixes the port at `3118`; it doesn't implement Claude Code's port-selection logic.

## Client registration

For a server without explicit `oauth.clientId` settings, Claude Code obtains a registration in one of these ways:

1. Reuse the matching entry in its MCP OAuth credential store.
2. Use client ID metadata discovery when the authorization server advertises support.
3. Dynamically register a native client with the authorization server.

For dynamic registration, this version requests a native client with `token_endpoint_auth_method: "none"`. The server can still return a `client_secret`, which Claude Code saves with the registration. An explicitly configured client secret can be supplied through the CLI (`--client-secret` or `MCP_CLIENT_SECRET`); it isn't a `clientSecret` field in the project server's `oauth` object.

At the token endpoint, Claude Code exchanges the code with the PKCE verifier and redirect URI. Depending on the client information and server metadata, it uses `none` (client ID only), `client_secret_post` (credentials in the form body), or `client_secret_basic` (credentials in the HTTP Authorization header). A secret isn't part of the browser request.

## Credential storage on macOS

Claude Code stores MCP OAuth data in this Keychain generic password item by default:

| Field | Value |
| --- | --- |
| Service | `Claude Code-credentials` |
| Account | Current macOS username, or `claude-code-user` when the username does not match a safe character pattern |

If `CLAUDE_CONFIG_DIR` or `CLAUDE_SECURESTORAGE_CONFIG_DIR` is set, Claude Code appends the first eight hex characters of the SHA-256 hash of the normalized directory to the service name:

```text
Claude Code-credentials-<hash8>
```

Large credential documents can be split into a separate encrypted Keychain item (`<service>-overflow-a` or `<service>-overflow-b`). Treat these as credential stores: they can contain tokens for more than one connection.

If the Keychain write is unavailable and the code falls back to plaintext, the path is:

```text
~/.claude/.credentials.json
```

For a custom secure-storage/config directory, the file is `.credentials.json` inside that directory.

## Registration key and stored fields

The credentials map keys MCP registrations by server name and the first 16 hex characters of the SHA-256 hash of the JSON containing `type`, `url`, and `headers` (default `{}`). For the Figma config above, the JSON hashed is:

```json
{"type":"http","url":"https://mcp.figma.com/mcp","headers":{}}
```

`mcpOAuth` can hold the client ID, returned secret, issuer, redirect URI, tokens, expiry, scope, and discovery state. Explicitly configured secrets can live in `mcpOAuthClientConfig` under the same key. Changing the server name, URL, transport, or headers can make Claude Code look up a different entry.
