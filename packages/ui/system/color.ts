// The theme colours an effect can be told to use. They are token names, never raw colours, so an
// effect follows the theme, dark mode and high contrast. The registry build inlines what an
// effect uses.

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

/** The CSS value of a colour token: `var(--accent)`. */
export const tokenColor = (token: ColorToken): string => `var(--${token})`;
