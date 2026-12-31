---
"kolamui": patch
---

`kolam update` now brings a project's theme block up to date too:

- It adds the theme settings a newer Kolam brought, such as `--duration-ambient`, and keeps every edit you made to the block. `kolam doctor` says when some are missing.
- `kolam theme add` and `kolam theme set` no longer treat a block an older Kolam wrote as edited, so they work with `--yes` after an upgrade.
- It sets the `kolam` version in kolam.json, and names the items whose new version has the same files.

Also fixed: `kolam list` no longer offers an older version of the agent skill, `kolam migrate primitives` no longer asks you to change Kolam's own files by hand, and `kolam add` suggests the nearest name when you mistype one.
