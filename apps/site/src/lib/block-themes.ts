import { generateScopedThemeBlock, themeFile, themeTokens, tokens } from "@kolamui/tokens";
import type { PreviewThemeOption } from "./block-preview-theme.ts";
import { previewThemes } from "./components/preview-options.ts";

/**
 * The themes a block's preview switches between, worked out when the site is built: every free
 * built-in theme in light and dark, and High contrast once, since it is light only.
 */
export const blockThemeOptions: readonly PreviewThemeOption[] = previewThemes.flatMap((theme) => {
  const view = themeTokens(tokens, themeFile(theme.id)).color.tokens;
  const colour = (name: string, mode: "light" | "dark") =>
    view.find((token) => token.name === name)?.value[mode] ?? "transparent";
  const option = (mode: "light" | "dark", label: string): PreviewThemeOption => ({
    theme: theme.id,
    mode,
    label,
    swatch: [colour("accent", mode), colour("primary", mode)],
  });
  return theme.dark
    ? [option("light", `${theme.name} Light`), option("dark", `${theme.name} Dark`)]
    : [option("light", theme.name)];
});

/** The declarations of the first rule whose selector list starts with `selector`. */
function declarations(css: string, selector: string): string {
  const start = css.indexOf(`\n${selector}`);
  const open = css.indexOf("{", start);
  const end = css.indexOf("\n}", open);
  if (start < 0 || open < 0 || end < 0) throw new Error(`The theme has no rule for ${selector}.`);
  return css.slice(open + 1, end);
}

/**
 * A theme's tokens for a whole page: light on the root, and each mode wherever the page sets
 * `data-mode`, so a part that is always dark stays dark.
 */
export function pageThemeCss(theme: string): string {
  const scoped = generateScopedThemeBlock(tokens, theme);
  const light = declarations(scoped, `[data-theme="${theme}"] {`);
  const dark = declarations(scoped, `[data-mode="dark"] [data-theme="${theme}"],`);
  return `:root, [data-mode="light"] {${light}\n}\n[data-mode="dark"] {${dark}\n}\n`;
}

/** Each theme's tokens by its id. */
export const blockThemeCss: Readonly<Record<string, string>> = Object.fromEntries(
  previewThemes.map((theme) => [theme.id, pageThemeCss(theme.id)]),
);
