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

const variable = (family: string, name: string): FontPackage => ({
  family,
  package: `@fontsource-variable/${name}`,
  imports: [`@fontsource-variable/${name}`],
  variable: true,
});

const statics = (family: string, name: string, weights: number[]): FontPackage => ({
  family,
  package: `@fontsource/${name}`,
  imports: weights.map((weight) => `@fontsource/${name}/${weight}.css`),
  variable: false,
});

/**
 * The fonts Kolam can install, by family. Body: Geist, Inter, IBM Plex Sans, DM Sans and Hind;
 * headings: Fraunces and Source Serif 4; code: Geist Mono, JetBrains Mono and IBM Plex Mono.
 * Static families load the weights the type scale uses: 400 to 700 for text, 400 and 500 for code.
 */
export const fontPackages: readonly FontPackage[] = [
  variable("Geist", "geist"),
  variable("Geist Mono", "geist-mono"),
  variable("Inter", "inter"),
  variable("IBM Plex Sans", "ibm-plex-sans"),
  variable("DM Sans", "dm-sans"),
  statics("Hind", "hind", [400, 500, 600, 700]),
  variable("Fraunces", "fraunces"),
  variable("Source Serif 4", "source-serif-4"),
  variable("JetBrains Mono", "jetbrains-mono"),
  statics("IBM Plex Mono", "ibm-plex-mono", [400, 500]),
];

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

/** The fonts a theme's seed names (body, then code), each package once. */
export function themeFonts(seed: Pick<ThemeSeed, "font">): ThemeFonts {
  const packages: FontPackage[] = [];
  const unknown: string[] = [];
  for (const family of new Set(Object.values(seed.font))) {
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
