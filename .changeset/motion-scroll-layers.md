---
"@kolamui/motion": minor
---

`Parallax` from `@kolamui/motion/scroll` moves a layer slower than the page as it scrolls: `speed` 0.5 is half the scroll speed, 0 stands still in the view and below 0 it goes the other way. The same entry has `playOnScroll`, which ties any keyframes to how far an element has gone through the view, and `playWithScroller`, which ties them to how far a box or the page has scrolled. Both run on the browser's scroll timelines, and on a scroll listener with the same result where there are none. `Parallax` changes `transform` alone, and rests with reduced motion and on touch screens under 640 px wide.
