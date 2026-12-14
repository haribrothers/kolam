import type { FontCategory } from "./font-catalog";
import type { FontLookup, FontPackage } from "./fonts";

/**
 * The Google Fonts families Kolam knows, each joined to its Fontsource package, are recorded in
 * `@kolamui/tokens/google-fonts.json` by `scripts/google-fonts.ts`. The CLI reads the list to
 * install a family outside the curated fonts without the network; the Type page browses it.
 */

export type GoogleCategory = "Sans" | "Serif" | "Display" | "Handwriting" | "Mono";

/** One Google family, as the list records it. */
export interface GoogleFamily {
  family: string;
  category: GoogleCategory;
  /** The scripts it covers, by name, A to Z: "Devanagari", "Latin". */
  scripts: string[];
  /** When Google added it, as YYYY-MM-DD. */
  added: string;
  /** Its Fontsource id, when Fontsource has it; without one it can't be installed yet. */
  fontsource?: string;
  /** True when Fontsource has a variable package for it. */
  variable?: boolean;
  /** The static weights to load, for a family with no variable package. */
  weights?: number[];
}

/** The weights the type scale and bold text use; a static family loads the ones it has. */
export const typeScaleWeights: readonly number[] = [400, 500, 600, 700];

/**
 * The static weights to load from the ones Fontsource has: those the type scale uses, or else the
 * one closest to regular, so every family loads at least one file.
 */
export function staticWeights(available: readonly number[]): number[] {
  const used = typeScaleWeights.filter((weight) => available.includes(weight));
  if (used.length > 0) return used;
  const closest = [...available].sort((a, b) => Math.abs(a - 400) - Math.abs(b - 400))[0];
  return closest === undefined ? [400] : [closest];
}

const categories: Partial<Record<GoogleCategory, FontCategory>> = {
  Sans: "sans",
  Serif: "serif",
  Mono: "mono",
};

/** The npm package that self-hosts a Google family, or undefined when Fontsource has none. */
export function googleFontPackage(family: GoogleFamily): FontPackage | undefined {
  if (!family.fontsource) return undefined;
  const category = categories[family.category];
  const about = {
    family: family.family,
    scripts: family.scripts,
    ...(category ? { category } : {}),
  };
  if (family.variable) {
    const name = `@fontsource-variable/${family.fontsource}`;
    return { ...about, package: name, imports: [name], variable: true };
  }
  const name = `@fontsource/${family.fontsource}`;
  const weights = family.weights?.length ? family.weights : [400];
  return {
    ...about,
    package: name,
    imports: weights.map((weight) => `${name}/${weight}.css`),
    variable: false,
  };
}

/** The installable Google family a name means: its Fontsource id or family name, in any case. */
export function findGoogleFamily(
  families: readonly GoogleFamily[],
  name: string,
): GoogleFamily | undefined {
  const wanted = name.trim().toLowerCase();
  const slug = wanted.replace(/\s+/g, "-");
  return families.find(
    (family) =>
      family.fontsource !== undefined &&
      (family.fontsource === slug || family.family.toLowerCase() === wanted),
  );
}

/** A font lookup over the Google list, by family name, for theme generation. */
export function googleFontLookup(families: readonly GoogleFamily[]): FontLookup {
  const byFamily = new Map(families.map((family) => [family.family, family]));
  return (name) => {
    const family = byFamily.get(name);
    return family ? googleFontPackage(family) : undefined;
  };
}
