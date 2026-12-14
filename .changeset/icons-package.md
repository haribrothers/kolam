---
"@kolamui/icons": minor
---

First release of `@kolamui/icons`: one set of icon names for every pack. `<Icon name="calendar" />` draws the name in the project's pack (Lucide by default, or Phosphor, Tabler, Heroicons, Remix Icon or Hugeicons), and a name the pack lacks is drawn by Lucide with one warning per name in development. `iconMap` points a name at another drawing, named exports such as `Calendar` tree-shake to one icon each, and `@kolamui/icons/names.json` lists every name. `@kolamui/icons/avatar` makes seeded kolam, geometric or initials avatars as SVG with `generateAvatar(seed, { style, shape })`.
