---
"@kolamui/motion": minor
---

`Motion` and `MotionList` take `trigger="in-view"` to play when they scroll into view, with `amount` (how much must show, 0.25 by default) and `once` (true by default). Content waits hidden only after hydration, so server-rendered, printed and script-less pages show everything.
