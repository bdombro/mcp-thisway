# Skills

A skill is a `SKILL.md` instruction document plus optional extra files, stored once on the server. Agents get them two ways: over MCP from the gateway, and as real folders written into each agent's skills directory by `toolway pull`.

## Fields

| Field | Notes |
| --- | --- |
| `slug` | Unique key and the folder name on disk |
| `name`, `description` | Description is what the agent matches on before loading the skill |
| `body` | The `SKILL.md` instructions, up to 200,000 chars |
| `enabled` | Off hides it from agents without deleting it |
| files | Extra files by relative path (references, scripts, templates) |

## Adding skills

| From | How |
| --- | --- |
| GitHub | `toolway skills install owner/repo` or a GitHub URL. `--list` shows the skills in the repo, `--skill <name or path>` picks one |
| skills.sh | `toolway skills install <skills.sh link>` |
| Local file | `toolway skills install ./my-skill.md` (`.md` or `.txt`, up to 200 KB) |
| Your agents | `toolway push` / `migrate` import every agent skills folder it finds |
| An agent | `write_skill` (full `SKILL.md` body) and `write_skill_file` (one extra file) |
| Dashboard | `/skills` |

## Over MCP

Enabled skills appear in the brief's skills index and in `search_context` results. The agent loads one with `read_skill` (body plus file list) and `read_skill_file` (one file by path). Disabled skills don't show up in either.

## On disk

`toolway pull` (and `sync`, `setup`) writes each enabled skill into every detected agent skills directory:

| Agent | Directory |
| --- | --- |
| Claude Code | `~/.claude/skills` |
| Universal | `~/.agents/skills` |
| Codex | `~/.codex/skills` |
| Cursor | `~/.cursor/skills` |
| Grok | `~/.grok/skills` |
| Gemini | `~/.gemini/skills` |
| Antigravity | `~/.gemini/config/skills` |
| OpenCode | `~/.config/opencode/skills` |

Limit it with `--agents` or send everything to one place with `--skills-dir <path>`. If no agent is detected it falls back to Claude Code.

Each written folder gets a `.toolway` marker file. On the next pull, marked folders are replaced wholesale; folders without the marker are treated as yours and left alone, even if the name matches.

## Gotchas

- Edits made directly inside a marked folder are overwritten on the next pull. Edit the skill on the server instead.
- Pull only writes enabled skills. It doesn't delete folders for skills you've since disabled or deleted; remove those by hand.
