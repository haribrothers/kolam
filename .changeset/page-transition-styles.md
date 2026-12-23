---
"@kolamui/motion": minor
---

`PageTransition` from `@kolamui/motion/transition` changes pages in one of five styles: `fade`, `slide` in the direction the page reads, `wipe` with a slanted edge, `iris` opening from the link that was followed, and `kolam`, the panel with the kolam line. It plays through the View Transitions API, becomes a short fade with reduced motion, and skips itself when a page takes longer than 3 seconds. `KolamWipe` stays as the same thing as `style="kolam"`.
