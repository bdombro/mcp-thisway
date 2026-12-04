# E4: Script connectors

Branch: `main`

A connector that wraps a CLI or a pasted script, so tools like gws, gh, or an org-specific script show up as named gateway tools. They're available over MCP, `toolway call` and HTTP, and calls appear in the activity log like any other tool. This is the first connector that isn't an MCP server or an HTTP API, and it's the concrete case behind calling the app a tool gateway.

## Vision

toolway becomes a tool gateway: one place where your accounts and tools live, reached by any agent over MCP, from the shell, or over HTTP, with every call in one log. Connectors stop being only MCP servers and HTTP APIs; your own scripts and CLIs are connectors too, and skills can ship with the tools they describe.

This epic adds the script connector, so CLIs like gws become gateway tools without a wrapper.

## Plans

| ID | Plan | Status |
| --- | --- | --- |
| P1 | [Script connector backend](plans/P1__script_connector/README.md) | design (proposed requirements, open questions) |

Likely follow-ups, not planned yet: a dashboard form for script connectors, and connector bundles (a connector that ships its own skills, such as gws's).
