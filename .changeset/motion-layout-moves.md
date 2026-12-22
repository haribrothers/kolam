---
"@kolamui/motion": minor
---

`MotionLayout` from `@kolamui/motion/layout` moves things to their new places instead of letting them jump. Children that change order slide there, and an element with an `id` moves and resizes into another one with the same id, such as a card's image into its dialog's, and back when that goes. It runs on `--spring-gentle` with transforms alone, loads Motion only once it is needed, and moves nothing with reduced motion.
