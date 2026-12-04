# Epics

| ID | Epic | Branch | Status |
| --- | --- | --- | --- |
| E1 | [Toolway rename and Runelay cleanup](E1__runelay_cleanup/README.md) | `main` | ✅ complete |
| E3 | [HTTP API and CLI parity](E3__http_api_cli_parity/README.md) | `main` | design complete (ready for architecture) |
| E4 | [Script connectors](E4__script_connectors/README.md) | `main` | design (proposed requirements, open questions) |

Delivery order: E1 -> E3 -> E4. E1 includes OAuth cleanup and callback-path work.

E4 is easiest to try once E3's CLI can create and edit connectors (E3 P1, slice 2). It can also be driven directly through the HTTP API from a dashboard session.
