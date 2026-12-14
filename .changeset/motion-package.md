---
"@kolamui/motion": minor
"@kolamui/tokens": minor
---

New package `@kolamui/motion`: CSS presets on the motion tokens (`data-motion` and `data-motion-list`), the `Motion` and `MotionList` wrappers, `MotionConfig` and `useReducedMotion`. JavaScript presets such as `pop` load Motion (motion.dev) on first use, so pages with only CSS presets never download it. `@kolamui/tokens` maps the duration tokens into Tailwind, so `duration-base` and `duration-fast` work like `ease-enter`.
