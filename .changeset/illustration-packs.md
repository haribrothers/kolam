---
"kolamui": minor
"@kolamui/schema": minor
"@kolamui/registry": minor
---

Your own illustrations: `kolam illustrations add-pack <dir> --name <name> [--keep-colours]` turns a folder of SVGs into drawings named `<name>/<file>`, used as `<Illustration name="brand/rocket" />`. Each file is cleaned like an icon pack (scripts, event handlers and outside references removed, with the cleaned files named), and its colours map to the theme: the darkest line colour becomes `foreground`, the most saturated colour `accent` and the remaining light colours `faint-foreground`, unless `--keep-colours` is set. The drawings go to `aliases.lib/illustrations/<name>/`, `kolam.json` records the pack in the new `illustrationPacks` field, the installed Illustration component imports it, and running the command again rewrites only the drawings whose files changed. Two files that map to the same name stop the command with an error naming both.

Icon and Illustration are now core components (kind `component`, Data display): `kolam add icon` and `kolam add illustration` install them to `components/ui/` as before.
