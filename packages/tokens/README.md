# @kolamui/tokens

Kolam's design tokens and the CSS variables built from them: colour primitives, light and dark modes, the high-contrast theme, spacing, radius, sizes, density, motion, z-index, opacity and typography.

> Kolam is in private alpha. Nothing is released yet; only canary builds are published.

## Use the CSS

```ts
import "@kolamui/tokens/tokens.css";
```

Then use the tokens by name, for example `var(--primary)` or `var(--radius-md)`.

- `data-mode="light"` or `data-mode="dark"` on any element switches the colour mode for that subtree. Without it, the page follows the OS colour scheme.
- `data-theme="high-contrast"` selects the high-contrast theme (light only). In light mode, `prefers-contrast: more` applies the same contrast overrides.
- `data-density="compact" | "default" | "comfortable"` sets control heights and paddings.
- `data-radius="none" | "sm" | "lg" | "full"` previews another corner radius setting.
- Typography classes: `.display-xl`, `.h1` to `.h4`, `.body`, `.ui`, `.caption`, `.code` and more.

## Use the tokens in code

```ts
import { generateCss, tokens } from "@kolamui/tokens";

tokens.color.tokens.find((t) => t.name === "accent")?.value.light; // "#E0502A"

const css = generateCss(tokens); // the same CSS as tokens.css
```

`tokens` is typed (`Tokens`), and the raw file ships as `@kolamui/tokens/tokens.json`.

## Licence

MIT
