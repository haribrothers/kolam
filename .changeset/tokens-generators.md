---
"@kolamui/tokens": minor
---

Generate `kolam.css`, the Tailwind CSS 4 `@theme` mapping (`theme.css`), a W3C design-tokens file and a Figma Variables payload from one token source. The build stops when a colour's value differs from the primitive it refers to or a token has no usage note, and `checkContrast` and `checkStatedRatios` check every token's contrast. `generateProjectCss` and `generateThemeBlock` write a project's density, radius and layout style. `tokens.css` is now `kolam.css`.
