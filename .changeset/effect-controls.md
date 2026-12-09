---
"kolamui": minor
"@kolamui/registry": minor
"@kolamui/schema": minor
---

`kolam build` and `kolam check` now check motion-library items. An item with `meta.family`, `meta.reducedMotion` or `meta.controls` must carry all of them and `meta.tags`, its controls must be well formed, and a colour control must take theme token names only, never a raw colour. The MCP tool `kolam_get_item` returns an effect's playground controls as `controls` (null for other items). `@kolamui/schema` exports the `effectControl` and `motionLibraryMeta` schemas.
