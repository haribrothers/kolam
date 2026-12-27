import { isPreviewLook, type PreviewLook } from "../components/preview-settings.ts";

/**
 * How a playground's stage is shown, apart from the item's own settings: the theme, the look, the
 * mode, the reading direction and whether motion is reduced. The Style tab changes these; the
 * stage applies them to its subtree only, so the rest of the page keeps the site's own theme.
 */

/** Light, dark, or the high-contrast theme, which is light only. */
export type PlaygroundMode = "light" | "dark" | "high-contrast";

export type PlaygroundDirection = "ltr" | "rtl";

export interface PlaygroundView {
  /** A theme id from the Theme select, such as "kolam" or "peacock". */
  theme: string;
  look: PreviewLook;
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

/** The view a playground starts in: the default theme and look, in the site's current mode. */
export function defaultView(dark: boolean, look: PreviewLook = "flat"): PlaygroundView {
  return { theme: "kolam", look, mode: dark ? "dark" : "light", dir: "ltr", reduced: false };
}

/**
 * What the reader picked on the Style tab. A setting left out follows its default; the mode's
 * default is the site's own light or dark mode.
 */
export type PickedView = Partial<PlaygroundView>;

/**
 * The query parameters the stage's settings live in. The hyphen keeps them apart from an item's
 * props, which can have names such as `mode`.
 */
export const viewParams = {
  theme: "stage-theme",
  look: "stage-look",
  mode: "stage-mode",
  dir: "stage-dir",
  reduced: "stage-motion",
} as const satisfies Record<keyof PlaygroundView, string>;

const modes = Object.keys(modeLabels);

/** The settings a query string picks; a value the stage can't take is left out. */
export function viewFromQuery(query: URLSearchParams, themes: readonly string[]): PickedView {
  const picked: PickedView = {};
  const theme = query.get(viewParams.theme);
  if (theme !== null && themes.includes(theme)) picked.theme = theme;
  const look = query.get(viewParams.look);
  if (isPreviewLook(look)) picked.look = look;
  const mode = query.get(viewParams.mode);
  if (mode !== null && modes.includes(mode)) picked.mode = mode as PlaygroundMode;
  const dir = query.get(viewParams.dir);
  if (dir === "ltr" || dir === "rtl") picked.dir = dir;
  if (query.get(viewParams.reduced) === "reduced") picked.reduced = true;
  return picked;
}

/**
 * The query parameters of the picked settings. A picked mode is always written, since the reader
 * who opens the link may have the site in the other one; anything else only once it differs from
 * the default.
 */
export function viewQuery(picked: PickedView, defaults: PlaygroundView): [string, string][] {
  const found: [string, string][] = [];
  if (picked.theme !== undefined && picked.theme !== defaults.theme)
    found.push([viewParams.theme, picked.theme]);
  if (picked.look !== undefined && picked.look !== defaults.look)
    found.push([viewParams.look, picked.look]);
  if (picked.mode !== undefined) found.push([viewParams.mode, picked.mode]);
  if (picked.dir !== undefined && picked.dir !== defaults.dir)
    found.push([viewParams.dir, picked.dir]);
  if (picked.reduced) found.push([viewParams.reduced, "reduced"]);
  return found;
}

/** The theme the stage shows: high contrast replaces the picked theme. */
export function stageTheme(view: PlaygroundView): string | undefined {
  if (view.mode === "high-contrast") return "high-contrast";
  return view.theme === "kolam" ? undefined : view.theme;
}

/**
 * The attributes of the stage's two scopes. The theme goes on the outer one and the mode on the
 * inner one, which is how a scoped theme block reads them; the look joins the mode. High contrast
 * has no mode, since a mode on the inner scope would bring back the default theme's colours.
 */
export function stageScopes(view: PlaygroundView): {
  theme: { "data-theme"?: string };
  mode: { "data-mode"?: "light" | "dark"; "data-look"?: PreviewLook; dir: PlaygroundDirection };
} {
  const theme = stageTheme(view);
  return {
    theme: theme ? { "data-theme": theme } : {},
    mode: {
      ...(view.mode === "high-contrast" ? {} : { "data-mode": view.mode }),
      ...(view.look === "flat" ? {} : { "data-look": view.look }),
      dir: view.dir,
    },
  };
}
