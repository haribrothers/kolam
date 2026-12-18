---
"kolamui": minor
"@kolamui/registry": minor
"@kolamui/schema": minor
---

`kolam build` and `kolam check` hold motion-library items to more rules. Every control in `meta.controls` needs a `group`. A background needs controls for its quiet zone (`quietZone`, `quietPadding`, `quietFeather` and `quietShape`) and `meta.drawsMoments: true`, which says it can draw any moment at any size. An item that installs `three` must load it with `import("three")`. Durations written in seconds in an animation or a transition count as raw values, as milliseconds do, and so do shadows in component effects.
