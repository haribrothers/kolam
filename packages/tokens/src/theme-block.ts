import highContrast from "../themes/high-contrast.json" with { type: "json" };
import indigo from "../themes/indigo.json" with { type: "json" };
import kolam from "../themes/kolam.json" with { type: "json" };
import neutral from "../themes/neutral.json" with { type: "json" };
import peacock from "../themes/peacock.json" with { type: "json" };
import turmeric from "../themes/turmeric.json" with { type: "json" };
import { fontImports } from "./fonts";
import { familyDeclarations, generateCss, lowerHex, semanticDeclarations } from "./generate";
import { withMotionScheme } from "./motion-schemes";
import { generateProjectCss, type ProjectSettings, type Radius } from "./project";
import { generateTailwindTheme } from "./tailwind";
import { type ThemeFile, themeTokens } from "./themes";
import type { Tokens } from "./types";

/** The committed theme files (`themes/<id>.json`), by id. */
export const builtInThemeFiles: Readonly<Record<string, ThemeFile>> = Object.fromEntries(
  ([kolam, neutral, turmeric, peacock, indigo, highContrast] as ThemeFile[]).map((t) => [t.id, t]),
);

/** The committed file of a built-in theme; throws for an unknown id. */
export function themeFile(id: string): ThemeFile {
  const file = builtInThemeFiles[id];
  if (!file) throw new Error(`Unknown theme "${id}".`);
  return file;
}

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
  /** A generated theme to write instead of a built-in one; `theme` is then ignored. */
  file?: ThemeFile;
}

/**
 * The theme block written into a project's CSS: an `@import` for each stylesheet that loads the
 * theme's fonts (first, so they stay ahead of every rule when the block follows Tailwind's import),
 * the theme's primitives and semantic tokens inline on :root (values that don't change with the
 * mode are `--k-` primitives the canonical names point at), the Tailwind mapping and variants, and
 * the project's density, radius and layout style. The project's radius wins; without one, the
 * theme's seed radius applies. A motion scheme other than `standard` replaces the duration, easing
 * and spring values; `standard` writes the same block as no scheme.
 */
export function generateThemeBlock(tokens: Tokens, options: ThemeBlockOptions = {}): string {
  const file = options.file ?? themeFile(options.theme ?? "kolam");
  const id = file.id;
  const themed = id === "kolam" && !options.file ? tokens : themeTokens(tokens, file);
  const view = options.motion ? withMotionScheme(themed, options.motion) : themed;
  const radius = options.radius ?? (file.seed.radius as Radius);
  const css = generateCss(view, { prefixed: true, radiusPreviews: false, radius });
  const project = generateProjectCss(view, {
    ...(options.density ? { density: options.density } : {}),
    ...(options.style ? { style: options.style } : {}),
    ...(options.motion ? { motion: options.motion } : {}),
  });
  return lowerHex(
    [
      themeBlockStart(id),
      ...fontImports(file.seed),
      css.trimEnd(),
      generateTailwindTheme(view, { prefixed: true }).trimEnd(),
      project.trimEnd(),
      themeBlockEnd,
      "",
    ].join("\n"),
  );
}

export function scopedBlockStart(theme: string): string {
  return `/* kolam:theme-scoped ${theme} */`;
}
export const scopedBlockEnd = "/* kolam:theme-scoped end */";

/** Finds a scoped theme block for one theme. */
export function findScopedBlock(css: string, theme: string): { start: number; end: number } | null {
  const start = css.indexOf(scopedBlockStart(theme));
  if (start === -1) return null;
  const end = css.indexOf(scopedBlockEnd, start);
  return end === -1 ? null : { start, end: end + scopedBlockEnd.length };
}

/**
 * A theme that applies only inside `[data-theme="<id>"]`: its own primitives and light and dark
 * semantic tokens, following data-mode on the element, an ancestor or a descendant, and the OS.
 */
export function generateScopedThemeBlock(tokens: Tokens, id: string): string {
  const file = themeFile(id);
  const view = themeTokens(tokens, file);
  const scope = `[data-theme="${id}"]`;
  const indent = (lines: string[]) => lines.map((line) => `  ${line}`);
  const light = semanticDeclarations(view, "light");
  const dark = semanticDeclarations(view, "dark");
  return lowerHex(
    [
      scopedBlockStart(id),
      `${scope} {`,
      ...indent([...familyDeclarations(file.families), ...light]),
      "}",
      `${scope} [data-mode="light"] {`,
      ...indent(light),
      "}",
      `[data-mode="dark"] ${scope},`,
      `${scope}[data-mode="dark"],`,
      `${scope} [data-mode="dark"] {`,
      ...indent(dark),
      "}",
      "@media (prefers-color-scheme: dark) {",
      `  :root:not([data-mode="light"]) ${scope}:not([data-mode="light"]) {`,
      ...indent(indent(dark)),
      "  }",
      "}",
      // Floating controls under a dark or light backdrop hint take that mode's tokens.
      `${scope} [data-backdrop="light"] [data-float] {`,
      ...indent(light),
      "}",
      `${scope} [data-backdrop="dark"] [data-float] {`,
      ...indent(dark),
      "}",
      scopedBlockEnd,
      "",
    ].join("\n"),
  );
}
