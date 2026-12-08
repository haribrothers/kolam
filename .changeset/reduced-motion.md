---
"@kolamui/motion": minor
"@kolamui/tokens": minor
"kolamui": minor
---

Reduced motion everywhere. With reduced motion, a loop (`shimmer`, `pulse-ring`) stops on its final frame and a spring never runs. `motion-reduce:` and `motion-safe:` in `@kolamui/tokens/theme.css` follow `data-reduced-motion`, which `MotionConfig` writes, as well as the system setting, so components inside `MotionConfig reducedMotion="always"` reduce their motion too. `kolam add motion` writes `motion.reducedMotion` from `kolam.json` into the installed motion file.
