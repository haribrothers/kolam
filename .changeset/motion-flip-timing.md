---
"@kolamui/motion": patch
---

`flip` now follows the `duration` and `ease` you pass to `Motion`, like the CSS presets. Without them it still turns over `--duration-slower` with `--ease-standard`.
