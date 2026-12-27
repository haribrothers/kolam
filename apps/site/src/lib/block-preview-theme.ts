/** The theme a block's preview shows, and the message that changes it without a reload. */

export interface PreviewThemeOption {
  /** The theme's id, such as `indigo`. */
  theme: string;
  mode: "light" | "dark";
  /** "Neel Dark"; High contrast, which is light only, has no mode in its name. */
  label: string;
  /** Its accent and its primary colour. */
  swatch: readonly [string, string];
}

/** The option's value in the select. */
export const themeOptionValue = ({ theme, mode }: Pick<PreviewThemeOption, "theme" | "mode">) =>
  `${theme}:${mode}`;

/** The option for a stored choice: a light-only theme keeps its one, anything unknown the first. */
export function storedThemeOption(
  options: readonly PreviewThemeOption[],
  { theme, mode }: { theme: string; mode: "light" | "dark" },
): PreviewThemeOption | undefined {
  const own = options.filter((option) => option.theme === theme);
  return own.find((option) => option.mode === mode) ?? own[0] ?? options[0];
}

/** What a block without a dark version says when a dark theme is picked. */
export const noDarkVersion = "This block has no dark version.";

/** The mode a block is drawn in: light when it has no dark version, whatever was picked. */
export function shownMode(picked: "light" | "dark", darkMode: boolean): "light" | "dark" {
  return darkMode ? picked : "light";
}

/** The shape of the message that gives a preview its tokens: `{ type: "kolam:tokens", css }`. */
export const previewTokensMessage = "kolam:tokens";

/** The message that draws a preview in a theme. The root's `color-scheme` says the mode. */
export function tokensMessage(css: string, mode: "light" | "dark") {
  return { type: previewTokensMessage, css: `${css}:root { color-scheme: ${mode}; }\n` } as const;
}

/** More than any theme needs; a longer text is a mistake. */
const maxCss = 100_000;

/**
 * The CSS of a tokens message, or undefined for anything else: another type, another shape, or a
 * message that didn't come from the page around the preview on the site's own origin.
 */
export function readTokensMessage(
  event: Pick<MessageEvent, "data" | "origin" | "source">,
  parent: { source: unknown; origin: string },
): string | undefined {
  if (event.source !== parent.source || event.origin !== parent.origin) return undefined;
  const { data } = event;
  if (typeof data !== "object" || data === null || Object.keys(data).length !== 2) return undefined;
  const { type, css } = data as Record<string, unknown>;
  if (type !== previewTokensMessage || typeof css !== "string" || css.length > maxCss) {
    return undefined;
  }
  return css;
}
