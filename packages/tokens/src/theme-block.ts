import { generateCss } from "./generate";
import { generateProjectCss, type ProjectSettings } from "./project";
import { generateTailwindTheme } from "./tailwind";
import type { Tokens } from "./types";

/** The comment lines around the theme block `kolam init` and `kolam theme add` manage. */
export function themeBlockStart(theme: string): string {
  return `/* kolam:theme ${theme} */`;
}
export const themeBlockEnd = "/* kolam:theme end */";

/** Finds the theme block in a CSS file: its theme id and where it starts and ends. */
export function findThemeBlock(css: string): { theme: string; start: number; end: number } | null {
  const start = /\/\* kolam:theme ([\w:-]+) \*\//.exec(css);
  if (!start || start[1] === "end") return null;
  const endAt = css.indexOf(themeBlockEnd, start.index);
  if (endAt === -1) return null;
  return { theme: start[1] as string, start: start.index, end: endAt + themeBlockEnd.length };
}

export interface ThemeBlockOptions extends ProjectSettings {
  /** Built-in theme id. */
  theme?: string;
}

/**
 * The theme block written into a project's CSS: the theme's primitives and semantic tokens inline
 * (values that don't change with the mode are `--k-` primitives the canonical names point at), the
 * Tailwind mapping and variants, and the project's density, radius and layout style.
 */
export function generateThemeBlock(tokens: Tokens, options: ThemeBlockOptions = {}): string {
  const theme = options.theme ?? "kolam";
  if (theme !== "kolam") throw new Error(`Unknown theme "${theme}".`);
  const css = generateCss(tokens, {
    prefixed: true,
    radiusPreviews: false,
    ...(options.radius ? { radius: options.radius } : {}),
  });
  const project = generateProjectCss(tokens, {
    ...(options.density ? { density: options.density } : {}),
    ...(options.style ? { style: options.style } : {}),
  });
  return [
    themeBlockStart(theme),
    css.trimEnd(),
    generateTailwindTheme(tokens, { prefixed: true }).trimEnd(),
    project.trimEnd(),
    themeBlockEnd,
    "",
  ].join("\n");
}
