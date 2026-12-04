---
"kolamui": minor
---

Add `kolam init` and `kolam add`. `init` checks the project, asks for primitives, theme, icons, layout and AI tools (or takes flags and `--yes`), writes `kolam.json`, the theme block in your Tailwind CSS file, the `cn()` helper and `AGENTS.md`, and installs its three runtime packages. `add` installs items and everything they use, checks each file's integrity, refuses unsafe paths, asks before another registry's npm packages and records what it installed in `kolam.lock`. Every command takes `--json`, `--cwd`, `--yes`, `--strict`, `--verbose` and `--registry`.
