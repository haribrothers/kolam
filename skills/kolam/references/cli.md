# The kolam CLI

Run every command from the project folder with `npx kolamui <command>` (the installed binary is `kolam`). Add `--json` for one JSON result on stdout, `--yes` to take defaults without questions, `--cwd <path>` to run in another folder.

| Command                               | Use it to                                                                                                |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `kolam init`                          | Set up Kolam in a project that has no `kolam.json` yet. Writes `kolam.json`, the theme block and `cn()`. |
| `kolam add <names…>`                  | Install components, blocks or templates and everything they use.                                         |
| `kolam add skill`                     | Install this skill for the AI tools in `kolam.json` (`--ai <ids>` picks them).                           |
| `kolam search <words…>`               | Find items in Kolam and the registries in `kolam.json`. `--kind block` narrows it.                       |
| `kolam list`                          | See installed items, their versions and which ones you edited.                                           |
| `kolam diff [names…]`                 | See what changed upstream. Never writes files.                                                           |
| `kolam update [names…]`               | Take newer versions; local edits are kept with a 3-way merge.                                            |
| `kolam update skill`                  | Update this skill the same way.                                                                          |
| `kolam restore [backup or name]`      | Put back the files from the last backup in `.kolam/backup`.                                              |
| `kolam remove <names…>`               | Back up and delete installed items. `--dry-run` lists the files first.                                   |
| `kolam theme add <id>`                | Replace the project theme with a built-in one. `--scoped` adds it for one part of the page.              |
| `kolam theme list`                    | List the built-in themes.                                                                                |
| `kolam migrate primitives --to radix` | Move every installed component to the other primitives (`--to base-ui` goes back).                       |
| `kolam doctor`                        | Check `kolam.json`, the aliases, the theme block and installed items.                                    |
| `kolam mcp`                           | Start the MCP server for coding agents (`--read-only` offers only the tools that read).                  |

## Conflicts

`kolam add` and `kolam update` merge upstream changes with local edits. When the same lines changed on both sides, the run stops and lists the conflicts. Without a terminal it exits with code 2. Ask the person which side to keep, then run again with `--prefer yours` or `--prefer registry`. Every run that writes files backs them up first; `kolam restore` undoes it.

## Exit codes

0 means done (warnings allowed), 1 an error, 2 conflicts left to settle. Error codes start with `E_`: `E_NOT_FOUND` (no such item or registry), `E_VALIDATION` (bad input or `kolam.json`), `E_CONFIRM_REQUIRED` (needs a yes from the person), `E_MERGE_UNRESOLVED` (conflicts), `E_PREVIEW_ITEM` (a preview item while `allowPreview` is false).
