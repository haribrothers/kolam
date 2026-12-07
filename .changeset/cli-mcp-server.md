---
"kolamui": minor
---

Add `kolam mcp`, a local MCP server for coding agents (start it with `npx -y kolamui mcp`; add `--read-only` to offer only the tools that read). Agents can search Kolam and the registries in `kolam.json`, read an item with its docs, usage and accessibility notes, read the project's theme tokens, see upstream changes, audit the project for raw colours, unlabelled icon buttons and unused items, add items and apply a built-in theme. Installs work exactly like `kolam add`: same settings, backups and `kolam.lock`, conflicts come back to the agent instead of being written, npm packages from other registries need a yes, unknown scopes never fall back to another registry, and URLs and GitHub sources are refused unless `mcp.allowRemoteSources` is `true`. Registry requests now carry an `X-Kolam-Run` id per command run or tool call.
