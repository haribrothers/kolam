---
"@kolamui/motion": minor
---

Animate things out. The exit presets `fade-out`, `scale-out` and `slide-out` (with `to`: `inline-start`, `inline-end`, `top` or `bottom`, following the page direction) play 25% faster than the matching enter with `--ease-exit`. `MotionPresence`, from the new `@kolamui/motion/presence` entry, keeps a removed child on the page while its `exit` plays, `aria-hidden` and `inert`, and turns it round if it comes back mid-exit. A `MotionList` with `exit` inside it lets rows removed together leave together, then moves the rows below up on `--spring-gentle`, loading Motion for that move only. With reduced motion every exit is a fade at `--duration-fast`.
