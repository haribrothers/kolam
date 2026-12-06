---
"kolamui": patch
"@kolamui/registry": patch
---

The CLI now ships `kolamui/reference.json`: every command and flag, the `kolam init` and `kolam registry init` questions, the MCP tools and each agent tool's setup, written from the CLI's own definitions when it is built. The docs site reads it, so the CLI reference and guides can't fall behind the CLI. `@kolamui/registry` now exports how an item is read for an agent (its docs, files and install command), shared by `kolam mcp` and the hosted MCP endpoint.
