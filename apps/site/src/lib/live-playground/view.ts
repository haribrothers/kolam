/**
 * How a playground's stage is shown, apart from the item's own settings: the theme, the mode,
 * the reading direction and whether motion is reduced. The toolbar changes these; the stage
 * applies them to its subtree only, so the rest of the page keeps the site's own theme.
 */

/** Light, dark, or the high-contrast theme, which is light only. */
export type PlaygroundMode = "light" | "dark" | "high-contrast";

export type PlaygroundDirection = "ltr" | "rtl";

export interface PlaygroundView {
  /** A theme id from the toolbar's Theme select, such as "kolam" or "peacock". */
  theme: string;
  mode: PlaygroundMode;
  dir: PlaygroundDirection;
  /** Shows the item's reduced-motion form, whatever the system setting is. */
  reduced: boolean;
}

export const modeLabels: Record<PlaygroundMode, string> = {
  light: "Light",
  dark: "Dark",
  "high-contrast": "High contrast",
};

export const directionLabels: Record<PlaygroundDirection, string> = { ltr: "LTR", rtl: "RTL" };

/** The view a playground starts in: the default theme, in the site's current mode. */
export function defaultView(dark: boolean): PlaygroundView {
  return { theme: "kolam", mode: dark ? "dark" : "light", dir: "ltr", reduced: false };
}

/** The theme the stage shows: high contrast replaces the picked theme. */
export function stageTheme(view: PlaygroundView): string | undefined {
  if (view.mode === "high-contrast") return "high-contrast";
  return view.theme === "kolam" ? undefined : view.theme;
}

/**
 * The attributes of the stage's two scopes. The theme goes on the outer one and the mode on the
 * inner one, which is how a scoped theme block reads them. High contrast has no mode, since a
 * mode on the inner scope would bring back the default theme's colours.
 */
export function stageScopes(view: PlaygroundView): {
  theme: { "data-theme"?: string };
  mode: { "data-mode"?: "light" | "dark"; dir: PlaygroundDirection };
} {
  const theme = stageTheme(view);
  return {
    theme: theme ? { "data-theme": theme } : {},
    mode:
      view.mode === "high-contrast" ? { dir: view.dir } : { "data-mode": view.mode, dir: view.dir },
  };
}
