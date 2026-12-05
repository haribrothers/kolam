# The Kolam MCP tools

`npx kolamui mcp` starts a server that works on the project in the current folder. It uses the same code as the CLI, so it follows `kolam.json`, keeps backups and updates `kolam.lock`. Every tool answers with an error telling you to run `npx kolamui init` when the project has no `kolam.json`.

| Tool                | Reads or writes | Use it to                                                                                                                |
| ------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `kolam_search`      | Reads           | Find items by what they do: `{ "query": "pricing monthly yearly switch" }`. Optional `kind`.                             |
| `kolam_get_item`    | Reads           | Read one item: files, docs, usage example, `uses`, `packages`, accessibility notes. `{ "name": "pricing-02" }`           |
| `kolam_diff`        | Reads           | See upstream changes to installed items, as `kolam diff --json` does. Optional `items`.                                  |
| `kolam_audit`       | Reads           | Find raw colours, radii and durations, icon buttons without labels and installed items nothing imports. Optional `path`. |
| `kolam_get_theme`   | Reads           | The theme id and the token values in the CSS file. `themeId` reads a built-in theme instead.                             |
| `kolam_add`         | Writes files    | Install items: `{ "items": ["pricing-02"] }`. Lists `+` new, `~` updated and `=` unchanged files.                        |
| `kolam_apply_theme` | Writes files    | Apply a built-in theme: `{ "themeId": "peacock" }`.                                                                      |

`kolam mcp --read-only` offers only the five tools that read.

## Working safely

- Search, then read the item, then add it. Don't guess item names.
- `kolam_add` never overwrites an edited file silently. When it returns `E_MERGE_UNRESOLVED` with conflicts, nothing was written for those files: show the person the conflicts and call again with `prefer: "yours"` or `prefer: "registry"` only after they choose.
- `E_CONFIRM_REQUIRED` means an item from another registry wants npm packages. Show the list, and call again with `allowPackages: true` only after the person agrees.
- `E_SOURCE_NOT_ALLOWED` means the project lets agents install only from Kolam and the registries in `kolam.json`. Don't work around it; the person can set `mcp.allowRemoteSources`.
- `E_NOT_FOUND` for `@scope/name` means the scope isn't in `registries`. Ask the person to add it.
- `kolam_apply_theme` refuses a theme block with local changes (`E_CONFIRM_REQUIRED`). Ask the person first.
- Every write is backed up in `.kolam/backup`; `npx kolamui restore` undoes the last one.
