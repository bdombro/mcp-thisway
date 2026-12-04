# Ideas

connectors for arbitrary CLI applications?

E4: Have an idea, but can't help but feel like i'm rebuilding argsbarg API

# v1.0.0

- First release based on the upstream MIT-licensed v0.6.12
- Rebranding as Toolway ([bdombro/toolway](https://github.com/bdombro/toolway))
- Major purging: Drop desktop, docker app, more in Epic 1.
- Adopt justfile for tooling entrypoint
- Direct OAuth with optional `callbackPath` for provider-specific callbacks
- Explicit bearer tokens no longer trigger an OAuth fallback. Connector errors distinguish expired credentials, required sign-in, and providers that reject unknown clients.
- Remote MCP connectors reopen explicitly rejected sessions and retry the rejected request once. Calls are not replayed after ambiguous failures.
- Connector details show MCP handshake metadata, server instructions, and each tool's parameters and schema.
- Call connector tools with `toolway call <source.tool>` or `POST /v1/sources/:name/tools/:tool/call`.



