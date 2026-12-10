---
"kolamui": minor
"@kolamui/registry": minor
"@kolamui/schema": minor
---

Icon packs. `kolam icons use <pack>` switches the project to Lucide, Phosphor, Tabler, Heroicons, Remix Icon or Hugeicons: it sets `iconLibrary` in `kolam.json`, installs the pack and points `components/ui/icon.tsx` at it, so components need no edits. `kolam icons check` counts the icons your source uses and warns about each one the pack lacks, with the `iconMap` line that fixes it. `kolam icons add-pack <dir> --name <name>` turns a folder of 24 × 24 SVGs into your own pack: colours become `currentColor`, scripts and outside links are removed, and names the pack lacks fall back to `--fallback` (Lucide by default). `kolam init --icons <pack>` installs the pack too, and `kolam add` warns about icons the pack lacks.

New items: `icon` and `illustration`, six spot illustrations in kolam line style that take their colours from the theme. Avatar gets `seed` and `fallback="kolam"` or `"geometric"` for generated art on the theme's chart colours. In `kolam.json`, `iconStyle` and `iconMap` now take effect, and `customIconPack` takes a kebab-case `name` and a `fallback` pack.
