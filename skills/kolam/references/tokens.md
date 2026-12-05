# Theme tokens

Every value that a theme can change is a token. Tailwind classes read the tokens, so the same markup follows the theme, light and dark mode, density and radius. Hard-coded values break that, so never use them.

## Colours

| Purpose         | Classes                                                                                                                                                                     |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Page and panels | `bg-background`, `bg-background-sunken`, `bg-surface`, `bg-surface-2`, `bg-popover`, `bg-sidebar`                                                                           |
| Text            | `text-foreground`, `text-muted-foreground`, `text-faint-foreground`, `placeholder:text-placeholder`                                                                         |
| Lines           | `border-border`, `border-input`, `divide-border`                                                                                                                            |
| Main action     | `bg-primary`, `hover:bg-primary-hover`, `text-primary-foreground`                                                                                                           |
| Quiet fills     | `bg-muted`, `hover:bg-muted-hover`, `hover:bg-hover`                                                                                                                        |
| Brand accent    | `bg-accent`, `text-accent-foreground`, `text-accent-text`, `bg-accent-subtle`                                                                                               |
| Status          | `bg-danger`, `text-danger-text`, `bg-danger-subtle`, `text-success-text`, `bg-success-subtle`, `text-warning-text`, `bg-warning-subtle`, `text-info-text`, `bg-info-subtle` |
| Focus           | `ring-ring`, `shadow-focus-ring`                                                                                                                                            |
| Charts          | `fill-chart-1` to `fill-chart-5`, `stroke-chart-1` to `stroke-chart-5`                                                                                                      |

Not allowed: `#e0502a`, `rgb(…)`, `hsl(…)`, `oklch(…)`, `bg-[#e0502a]`, palette classes such as `bg-orange-500`, `text-gray-600`, `bg-white`, `text-black`.

## Corners, spacing and size

- Corners: `rounded-control` (buttons, inputs), `rounded-card`, `rounded-overlay` (dialogs, popovers), `rounded-badge`, `rounded-chip`, or the scale `rounded-xs` to `rounded-3xl` and `rounded-full`. Not `rounded-[6px]`.
- Controls: `h-control` (follows density), `h-control-sm`, `h-control-md`, `h-control-lg`, `min-h-touch-min` for touch targets.
- Icons: `size-icon-sm`, `size-icon-md`, `size-icon-lg`.
- Cards and tables: `p-card-padding`, `h-table-row`.
- Shadows: `shadow-overlay`, `shadow-pop`.

## Motion

Durations are CSS variables: `duration-(--duration-fast)`, `duration-(--duration-base)`, `duration-(--duration-slow)`. Easing: `ease-standard`, `ease-enter`, `ease-exit`. Not `duration-200`, `duration-[250ms]` or `transition: all 300ms`. Reduced motion is handled by the components; respect it in your own animations with `motion-safe:`.

## Type

Text styles are classes: `display`, `h1` to `h4`, `lead`, `body`, `ui`, `ui-strong`, `small`, `caption`, `overline`, `code`. Fonts: `font-sans`, `font-mono`.

## Dark mode and layout

Don't write `dark:` colour overrides; the tokens already switch with the mode. The `inset:` variant styles something only inside a page shell with `data-layout-style="inset"`.
