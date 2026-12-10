---
"kolamui": minor
"@kolamui/tokens": minor
---

Glass headers turn more solid as the page scrolls, and floating controls tint for what is behind them. In the Glass look, an element marked `data-chrome` (`Sidebar` sets it) is the page background at 55% with a 24px blur at the top and moves smoothly to 90% over the first 160px of scrolling, with a scroll-driven CSS animation of the registered property `--chrome-alpha` and no script; `data-chrome="nearest"` follows its own scroll area instead of the page, and browsers without scroll-driven animations keep it at 85%. Mark a photo or video region with `data-backdrop="dark"`, `"light"` or `"busy"`, and the `data-float` controls inside it (the floating `Toolbar` and the message scroller's jump button set it) take a black 34% tint with the dark-mode tokens, a white 52% tint with the light-mode ones, or popover at 84% with a 32px blur. High contrast and reduced transparency keep both solid. The see-through contrast check now covers each hint, over black for `dark` and white for `light`. `kolam theme set look=glass` writes all of it into your project's look block, and `@kolamui/tokens/looks.css` has it for `data-look="glass"`.
