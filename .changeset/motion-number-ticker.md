---
"@kolamui/motion": minor
---

`useNumberTicker(value, ref, options)` returns the number to show while a value changes: it rolls from the number on show to the new value over `--duration-tick` with `--ease-standard`, read from the element. `from` sets the first number, `paused` holds it (off screen, say) until it can roll on, and with reduced motion, or inside `MotionConfig reducedMotion="always"`, it jumps straight to the new value.
