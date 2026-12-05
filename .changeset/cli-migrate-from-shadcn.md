---
"kolamui": minor
---

Add `kolam migrate from-shadcn` to move a shadcn/ui project to Kolam. It checks the project and prints a plan first (`--dry-run` stops there), then asks for each component whether to replace it with the Kolam item, keep your own file or review the diff (`--yes` takes the defaults; `--replace` and `--keep` name components). It writes `kolam.json` from `components.json`, turns your CSS variables into a local Kolam theme in OKLCH, installs the Kolam items, rewrites imports, records everything in `kolam.lock` and writes `kolam-migration.md`. Everything is backed up first: `kolam restore <timestamp>` undoes it, and a failure part-way puts every file back. It reads only your files and never contacts shadcn/ui. `kolam restore` now also removes a `kolam.lock` that the restored run created, and `kolam init` recognises a `@/*` path alias that points at the project root.
