---
"kolamui": minor
"@kolamui/registry": minor
"@kolamui/schema": minor
"@kolamui/motion": minor
---

Motion presets of your own: `kolam motion new <name>` writes `<name>.css` (keyframes on the motion tokens, with a reduced-motion fade) and `<name>.ts` into your `lib/motion` folder and imports the CSS into your stylesheet. `@kolamui/motion` adds `defineMotionPreset()`, which registers the name for `<Motion preset="…">`; `reduced` (`"fade"` or `"none"`) is required, and a preset with `spring` and `from` plays on a spring token like `pop`, with no CSS. `kolam check` now also checks an app's presets: one with no reduced-motion form or with a built-in preset's name fails, and a raw duration warns and names the nearest token. Registries can share a preset as an item of the new kind `motion-preset`, with a `reduced` field; `kolam add` writes the same two files and imports the CSS, and `kolam remove` takes the import out again.
