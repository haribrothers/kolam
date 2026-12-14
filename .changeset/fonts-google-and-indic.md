---
"@kolamui/tokens": minor
"kolamui": minor
"@kolamui/schema": patch
---

Fonts: `kolam theme set font=` and `kolam init --font` now take any Google Fonts family that has a Fontsource package, not only the 40 curated fonts, by Fontsource id or family name (`font=playfair-display/rajdhani/-`). The CLI finds it offline in the Google Fonts to Fontsource list that `@kolamui/tokens` ships as `@kolamui/tokens/google-fonts.json`, and installs the variable package, or one stylesheet per type-scale weight when there is none. A family with no package still exits with `E_VALIDATION` and writes nothing.

Indian scripts: every theme's `--font-heading` and `--font-sans` now end with "Noto Sans Devanagari Variable" and "Noto Sans Tamil Variable" before the generic families, and the theme block imports `@fontsource-variable/noto-sans-devanagari` and `@fontsource-variable/noto-sans-tamil`. Their `@font-face` rules carry a `unicode-range`, so the files load only on pages that show those letters. A role whose font already covers a script, such as Mukta for Devanagari, leaves that fallback out. `kolam theme set indic=off` drops the fallbacks and names their packages under `unusedPackages`; `indic=on` adds them back. The choice is kept as `kolam.json` `themeSeed.indic`, on by default.
