# E3: HTTP API and CLI parity

Branch: `main`

Everything you can do in the dashboard, you can do from `toolway` or plain HTTP with a key. Backend features can then be built and tried without first building a UI (E4 is the first such case), and the app works from a terminal and from scripts.

## Vision

toolway becomes a tool gateway: one place where your accounts and tools live, reached by any agent over MCP, from the shell, or over HTTP, with every call in one log. Connectors stop being only MCP servers and HTTP APIs; your own scripts and CLIs are connectors too, and skills can ship with the tools they describe.

This epic makes the shell and HTTP doors complete: anything the dashboard does, the CLI and API do too, so new backend features (starting with E4) can be tried before they have a UI.

## Plans

| ID | Plan | Status |
| --- | --- | --- |
| P1 | [CLI parity](plans/P1__cli_parity/README.md) | ✅ design complete |
