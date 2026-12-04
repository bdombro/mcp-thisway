# Memories

A memory is a Markdown note stored on the server and shared by every agent in the organization. Agents read and write them through the gateway; you manage them at `/memory`.

## Fields

| Field | Notes |
| --- | --- |
| `slug` | Unique key. Writes upsert by slug |
| `name`, `description` | Shown in indexes and search results. Description is what an agent sees before deciding to read the body |
| `type` | `user`, `feedback`, `project` or `reference`. Defaults to `project` |
| `body` | Markdown, up to 100,000 chars. `[[other-slug]]` links to another memory |
| `pinned` | Pinned memories are golden rules, listed at the top of every agent's brief. See [context-and-briefs.md](context-and-briefs.md) |

## How agents use them

- `search_context` finds candidates by text (see [context-and-briefs.md](context-and-briefs.md)).
- `read_memory` returns one memory with its links and backlinks.
- `write_memory` creates or updates by slug. Missing fields default to name = slug, empty description, type `project`, unpinned.
- `import_memory` writes up to 200 at once. Unchanged bodies are skipped, and one failing item doesn't stop the rest.

The gateway instructions tell agents to call `write_memory` as soon as you ask them to remember something, and not to keep memory in their own native files.

## Where they come from besides agents

- `toolway push` / `migrate` import Claude Code project memory (`~/.claude/projects/*/memory`), Codex `~/.codex/memories`, and global instruction files such as `~/.claude/CLAUDE.md`. See [cli.md](cli.md).
- The dashboard editor.

After a push, local memory folders whose every file made it to the server unchanged are archived, so the agent stops reading the stale local copy.

## Dashboard

`/memory` lets you create, edit, pin and delete, switch to a graph of `[[slug]]` links, and review health groups: stale memories (not updated in 30 days; fixed in the dashboard), broken links (a `[[slug]]` with no target) and isolated memories (no links in or out).

Every update snapshots the previous name, description and body. Open a memory's versions to compare or restore one.

## Gotchas

- Deleting is permanent and deletes the memory's versions too.
- The graph only draws links whose target exists. Broken links show up in health, not on the graph.
