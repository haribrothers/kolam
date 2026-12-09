---
"kolamui": minor
"@kolamui/registry": minor
"@kolamui/schema": minor
"@kolamui/motion": minor
---

Component effects: behaviour added to every component of a kind from outside, with nothing added to the component's file. `@kolamui/motion` adds `defineEffect()`, which takes an `id`, a `name`, a `description`, the effect's reduced-motion form (`"none"` or `"still"`), optional `engines` and an `install()` that returns its own clean-up. `ThemeProvider` takes them as `effects={[ripple]}`: each one is installed once, left running across re-renders, and cleaned up when it leaves the list or the provider unmounts. `kolam add ripple` adds the first one, ink that spreads from where a button is pressed: it writes `lib/effects/ripple.ts` and `lib/effects/ripple.css`, imports the CSS into your stylesheet and prints the line to add. Registries can share an effect as an item of the new kind `effect`, with `targets` (the `data-slot` names it looks for), `reducedMotion` and optional `engines`; the registry build fails an effect with no reduced-motion form. `kolam check` now also reads an app's effects and warns when no component in the project has the `data-slot` one looks for.
