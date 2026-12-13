---
"@kolamui/tokens": minor
"kolamui": minor
---

Themes have a heading font. `--font-heading` sets display and heading type and falls back to `--font-sans` when a theme names no heading font; `themeSeed.font` gains an optional `heading`. Kolam offers 40 curated open fonts and 12 named pairings (`curatedFonts`, `curatedFontsFor`, `fontPairings`), all self-hosted from Fontsource. Devanagari and Tamil text (Hindi, Marathi, Tamil) gets letter-spacing 0 and a line height of at least 1.4.

`kolam theme set font=<heading>/<body>/<code>` sets all three fonts at once, by Fontsource id or family name, with `-` keeping a role: it installs the packages, imports them in your CSS file, updates `themeSeed.font` and lists the packages no longer used. A font with no Fontsource package is refused and nothing is written. A change of fonts alone keeps your theme's colours. `sans=` and `mono=` keep working.

`kolam init` asks which fonts the theme should use after the look, offering seven pairings with Kolam selected; `--font <heading>/<body>/<code>` skips the question and `--yes` keeps the Kolam fonts.
