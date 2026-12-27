---
"kolamui": minor
"@kolamui/registry": minor
"@kolamui/schema": minor
---

Motion-library items have named presets. `kolam add marquee` brings `preset="slow-train"`, and any prop you set wins over the preset. Their colour props take any CSS colour as well as a theme colour token. In a registry, `meta.presets` lists an item's presets, the first of them its defaults, and each control in `meta.controls` can say which `group` it sits in. `kolam build` fails an item with controls but no presets, and `kolam_get_item` returns both.
