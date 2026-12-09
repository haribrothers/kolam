---
"kolamui": minor
"@kolamui/schema": minor
"@kolamui/tokens": minor
---

Motion schemes: `kolam theme set motion=<scheme>` and `kolam init --motion <scheme>` pick how the whole app moves, from `standard` (today's timing, the default), `expressive`, `calm`, `snappy` and `productive`. A scheme sets the duration, easing and spring tokens in the theme block together; the instant, tick, page, trace, loop and stagger timings and reduced motion stay the same in every scheme, and `standard` writes exactly the same block as before. The scheme is saved as `motion.scheme` in `kolam.json` and kept when you change other theme settings. `@kolamui/tokens` adds the scheme data, `withMotionScheme` and `motionSchemeDeclarations`, and `generateThemeBlock` takes a `motion` option.
