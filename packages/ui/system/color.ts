// The theme colours an effect can be told to use. Its defaults are token names, never raw colours,
// so an effect follows the theme, dark mode and high contrast; a project can give a colour of its
// own instead. The registry build inlines what an effect uses.

/** The theme colour tokens an effect's colour props take. */
export const colorTokens = [
  "accent",
  "foreground",
  "chart-1",
  "chart-2",
  "chart-3",
  "chart-4",
  "chart-5",
] as const;

/** A theme colour token name, such as `accent` or `chart-1`. */
export type ColorToken = (typeof colorTokens)[number];

/** The quiet colours some effects take too, for what rests in the background. */
export const neutralTokens = [
  // Text and lines first, then a fill.
  "faint-foreground",
  "muted-foreground",
  "border",
  "accent-subtle",
] as const;

/** Any CSS colour, such as `"#c2410c"`, for a colour the theme doesn't have. */
export type CssColor = string & Record<never, never>;

/**
 * The CSS value of a colour prop: `var(--accent)` for a theme colour token, and any other CSS
 * colour as it is. A chart colour the theme doesn't set falls back to the accent.
 */
export const tokenColor = (color: ColorToken | CssColor): string => {
  if (/^chart-[1-5]$/.test(color)) return `var(--${color}, var(--accent))`;
  return ([...colorTokens, ...neutralTokens] as string[]).includes(color)
    ? `var(--${color})`
    : color;
};
