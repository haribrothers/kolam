---
"@kolamui/motion": patch
---

`data-reduced-motion="always"` on `<html>` now reduces motion for `useReducedMotion` and every wrapper too, not only for CSS, so one setting in your app turns motion off everywhere. It applies to whatever moves after it changes, and without it the system setting still decides.
