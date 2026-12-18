---
"kolamui": minor
"@kolamui/registry": minor
"@kolamui/schema": minor
"@kolamui/motion": minor
"@kolamui/tokens": patch
---

Three motion items take their Kolam names: `glow-card`, `number-roll` and `glass-refraction`. `@kolamui/motion` exports the number hook as `useNumberRoll`, with `NumberRollOptions`. Motion-library items can now be in the families `navigation`, `showpieces` and `controls`, and a background says which group it belongs to in `meta.group`: `dots-grids`, `light-colour`, `shaders` or `kolam-originals`. `kolam build` and `kolam check` fail a background without one. `kolam add marquee` brings `edges` ("none", "fade", "blur" or "glass") in place of `fadeEdges`, and `scrollBoost`. `kolam add pulli-field` brings more dot shapes, a stipple effect, a click ripple and a quiet zone that keeps text marked `data-quiet` readable.
