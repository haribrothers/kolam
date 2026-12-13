import { curatedFontPackage, curatedFonts, type FontCategory } from "./font-catalog";
import type { ThemeSeed } from "./types";

/** An npm package that self-hosts a font family a theme can name. */
export interface FontPackage {
  /** The family a theme names in its seed, such as "Geist". */
  family: string;
  /** The npm package with the font files and their @font-face rules. */
  package: string;
  /** The stylesheets a project imports to load the family, in order. */
  imports: readonly string[];
  /**
   * True for one variable font file covering every weight, whose @font-face family is
   * "<family> Variable". Families without a variable package load one static file per weight.
   */
  variable: boolean;
  /** What the font is, when it is a text sans, a serif or a monospace; display faces have none. */
  category?: FontCategory;
  /** The scripts the font covers, by name: "Latin", "Devanagari". */
  scripts?: readonly string[];
}

/**
 * Finds the package of a family the curated fonts don't have, such as one from the Google Fonts
 * list (`googleFontLookup`); undefined when it knows none.
 */
export type FontLookup = (family: string) => FontPackage | undefined;

/**
 * The fonts Kolam can install, by family: the 40 curated fonts (D-208), each from its Fontsource
 * package. Static families load the weights the type scale uses.
 */
export const fontPackages: readonly FontPackage[] = curatedFonts.map(curatedFontPackage);

/**
 * The package that self-hosts a family: a curated font's, else the one `lookup` finds, else
 * undefined when Kolam doesn't know one.
 */
export function fontPackage(family: string, lookup?: FontLookup): FontPackage | undefined {
  return fontPackages.find((font) => font.family === family) ?? lookup?.(family);
}

/** A Noto fallback for an Indian script that heading and body stacks end with. */
export interface IndicFallback {
  script: "Devanagari" | "Tamil";
  /** The package, whose @font-face rules carry a unicode-range, so files load only for its letters. */
  font: FontPackage;
  /** The name the stack lists: the variable family's @font-face name. */
  stackName: string;
}

/** The Noto fallbacks for Devanagari and Tamil, in the order a stack lists them. */
export const indicFallbacks: readonly IndicFallback[] = (
  [
    ["Devanagari", "Noto Sans Devanagari"],
    ["Tamil", "Noto Sans Tamil"],
  ] as const
).map(([script, family]) => {
  const font = fontPackage(family);
  if (!font) throw new Error(`${family} is missing from the curated fonts.`);
  return { script, font, stackName: `${family} Variable` };
});

/** True unless the seed turns the Indian script fallbacks off. */
export function indicOn(seed: Pick<ThemeSeed, "indic">): boolean {
  return seed.indic !== "off";
}

/**
 * The fallbacks a role's font needs: one for each script it doesn't cover. A family Kolam knows
 * nothing about gets both.
 */
export function indicFallbacksFor(family: string, lookup?: FontLookup): IndicFallback[] {
  const scripts = fontPackage(family, lookup)?.scripts ?? [];
  return indicFallbacks.filter((fallback) => !scripts.includes(fallback.script));
}

/** The fonts a theme uses: the packages that load them, and the families no package covers. */
export interface ThemeFonts {
  /** One entry per package, in the order the theme names its families. */
  packages: FontPackage[];
  /** Families with no package in the font table; the project loads these itself. */
  unknown: string[];
}

/**
 * The fonts a theme's seed names (heading, body, then code), then the Noto fallbacks the heading
 * and body fonts need unless the seed turns them off, each package once; `lookup` finds the
 * packages of families outside the curated fonts.
 */
export function themeFonts(
  seed: Pick<ThemeSeed, "font" | "indic">,
  lookup?: FontLookup,
): ThemeFonts {
  const packages: FontPackage[] = [];
  const unknown: string[] = [];
  const add = (font: FontPackage) => {
    if (!packages.some((known) => known.package === font.package)) packages.push(font);
  };
  const { heading, sans, mono } = seed.font;
  for (const family of new Set([heading ?? sans, sans, mono])) {
    const font = fontPackage(family, lookup);
    if (font) add(font);
    else unknown.push(family);
  }
  if (indicOn(seed)) {
    const needed = new Set(
      [heading ?? sans, sans].flatMap((family) => indicFallbacksFor(family, lookup)),
    );
    for (const fallback of indicFallbacks) if (needed.has(fallback)) add(fallback.font);
  }
  return { packages, unknown };
}

/** The `@import` lines that load a theme's fonts, each stylesheet once. */
export function fontImports(
  seed: Pick<ThemeSeed, "font" | "indic">,
  lookup?: FontLookup,
): string[] {
  const specifiers = themeFonts(seed, lookup).packages.flatMap((font) => font.imports);
  return [...new Set(specifiers)].map((specifier) => `@import "${specifier}";`);
}
