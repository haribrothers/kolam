---
"@kolamui/motion": minor
---

Add `KolamWipe`, from the new `@kolamui/motion/transition` entry: wrap your layout in it and following a link to another page slides a panel in your foreground colour, the kolam line on it, across the page and uncovers the next one in `--duration-page` (640 ms). With reduced motion the pages cross-fade in 120 ms. It plays through the View Transitions API, slides the panel off the new page where the browser has none, works with the Next.js App Router and React Router (pass the pathname as `routeKey`), and skips the wipe for a page that takes over 3 seconds to show.
