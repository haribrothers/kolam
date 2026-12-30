# @kolamui/tokens

Kolam's design tokens and the files built from them: CSS variables for every mode and setting, the Tailwind CSS 4 mapping, a W3C design-tokens file and a Figma Variables payload.

> Kolam is in public preview. Until 1.0, a minor release may change how something works; see the [changelog](https://kolamui.com/changelog).

## Use the CSS

```css
@import "tailwindcss";
@import "@kolamui/tokens/kolam.css";
@import "@kolamui/tokens/theme.css";
```

`kolam init` writes the same CSS into your project, with your `kolam.json` settings. Use the tokens by name (`var(--primary)`, `var(--radius-md)`) or through Tailwind (`bg-surface`, `text-muted-foreground`, `rounded-card`, `shadow-overlay`, `h-control`).

- `data-mode="light"` or `data-mode="dark"` on any element switches the colour mode for that subtree. Without it, the page follows the OS colour scheme. The `dark:` variant follows `data-mode`.
- `data-theme="high-contrast"` selects the high-contrast theme (light only). In light mode, `prefers-contrast: more` applies the same contrast overrides.
- `data-density="compact" | "default" | "comfortable"` sets control heights and paddings; the nearest ancestor wins.
- `data-radius="none" | "sm" | "lg" | "full"` previews another corner radius setting.
- Typography classes: `.display-xl`, `.h1` to `.h4`, `.body`, `.ui`, `.caption`, `.code` and more.

## Files

| Export                                 | What it is                                                                                |
| -------------------------------------- | ----------------------------------------------------------------------------------------- |
| `@kolamui/tokens/kolam.css`            | Primitives, semantic tokens per mode, high contrast, density, radius, motion and the rest |
| `@kolamui/tokens/theme.css`            | Tailwind `@theme inline` mapping and the `dark:` variant                                  |
| `@kolamui/tokens/design-tokens.json`   | W3C Design Tokens format; dark and high-contrast values in `$extensions`                  |
| `@kolamui/tokens/figma-variables.json` | Body for Figma's `POST /v1/files/:key/variables`                                          |
| `@kolamui/tokens/tokens.json`          | The token source                                                                          |

## Use the tokens in code

```ts
import { checkContrast, generateCss, generateProjectCss, tokens } from "@kolamui/tokens";

tokens.color.tokens.find((t) => t.name === "accent")?.value.light; // "#E0502A"

generateCss(tokens); // the same CSS as kolam.css
generateProjectCss(tokens, { density: "compact", radius: "lg", style: "inset" });
checkContrast(tokens); // [] when every token meets its minimum
```

The build stops when a colour's value differs from the primitive its `ref` names, or when a token has no usage note.

## Licence

MIT
