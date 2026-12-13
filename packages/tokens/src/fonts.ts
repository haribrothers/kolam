import { curatedFontPackage, curatedFonts } from "./font-catalog";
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
}

/**
 * The fonts Kolam can install, by family: the 40 curated fonts (D-208), each from its Fontsource
 * package. Static families load the weights the type scale uses.
 */
export const fontPackages: readonly FontPackage[] = curatedFonts.map(curatedFontPackage);

/** The package that self-hosts a family, or undefined when Kolam doesn't know one. */
export function fontPackage(family: string): FontPackage | undefined {
  return fontPackages.find((font) => font.family === family);
}

/** The fonts a theme uses: the packages that load them, and the families no package covers. */
export interface ThemeFonts {
  /** One entry per package, in the order the theme names its families. */
  packages: FontPackage[];
  /** Families with no package in the font table; the project loads these itself. */
  unknown: string[];
}

/** The fonts a theme's seed names (heading, body, then code), each package once. */
export function themeFonts(seed: Pick<ThemeSeed, "font">): ThemeFonts {
  const packages: FontPackage[] = [];
  const unknown: string[] = [];
  const { heading, sans, mono } = seed.font;
  for (const family of new Set([heading ?? sans, sans, mono])) {
    const font = fontPackage(family);
    if (!font) unknown.push(family);
    else if (!packages.includes(font)) packages.push(font);
  }
  return { packages, unknown };
}

/** The `@import` lines that load a theme's fonts, each stylesheet once. */
export function fontImports(seed: Pick<ThemeSeed, "font">): string[] {
  const specifiers = themeFonts(seed).packages.flatMap((font) => font.imports);
  return [...new Set(specifiers)].map((specifier) => `@import "${specifier}";`);
}
