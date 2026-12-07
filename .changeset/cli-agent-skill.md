---
"kolamui": minor
---

`kolam init` now sets up the AI tools you pick: the MCP server config for tools that read one from the project (or a snippet to paste for those that keep it in global settings), and the Kolam agent skill, which teaches agents the CLI, theme tokens, Base UI or Radix, `kolam.json` and the MCP tools. Add the skill later with `kolam add skill` (`--ai <tools>` picks the tools) and update it with `kolam update skill`, which keeps your edits with the same 3-way merge as any item. `kolam theme add` now backs up the CSS file and `kolam.json` first, so `kolam restore` can undo it.
