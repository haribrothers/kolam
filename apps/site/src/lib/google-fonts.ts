/**
 * The Google Fonts families the Type page browses once "Browse all Google Fonts" is on. The list
 * is `@kolamui/tokens/google-fonts.json`, the one the CLI installs from; the page loads it only
 * when the switch turns on. Previews then come from Google's servers, but a picked family always
 * installs from its Fontsource package, so apps serve the files themselves.
 */
import { type GoogleCategory, type GoogleFamily, googleFontPackage } from "@kolamui/tokens";

export type { GoogleCategory, GoogleFamily };

export const googleCategories: readonly GoogleCategory[] = [
  "Sans",
  "Serif",
  "Display",
  "Handwriting",
  "Mono",
];

export const googleSorts = ["popular", "newest", "name"] as const;
export type GoogleSort = (typeof googleSorts)[number];
export const googleSortNames: Record<GoogleSort, string> = {
  popular: "Popular",
  newest: "Newest",
  name: "Name",
};

export interface GoogleFilter {
  query: string;
  /** A category, or "any". */
  category: GoogleCategory | "any";
  /** A script, or "any". */
  script: string;
  sort: GoogleSort;
}

export const defaultGoogleFilter: GoogleFilter = {
  query: "",
  category: "any",
  script: "any",
  sort: "popular",
};

/** How many rows the list shows at first, and how many more each "Show more" adds. */
export const googlePageSize = 8;

/**
 * The families a filter keeps, in its order. The list arrives most popular first, so Popular
 * keeps that order.
 */
export function filterGoogleFamilies(
  families: readonly GoogleFamily[],
  filter: GoogleFilter,
): GoogleFamily[] {
  const query = filter.query.trim().toLowerCase();
  const kept = families.filter(
    (family) =>
      (!query || family.family.toLowerCase().includes(query)) &&
      (filter.category === "any" || family.category === filter.category) &&
      (filter.script === "any" || family.scripts.includes(filter.script)),
  );
  if (filter.sort === "newest") {
    return kept.sort((a, b) => b.added.localeCompare(a.added) || a.family.localeCompare(b.family));
  }
  if (filter.sort === "name") return kept.sort((a, b) => a.family.localeCompare(b.family));
  return kept;
}

/** Every script some family covers, A to Z, for the Script filter. */
export function googleScripts(families: readonly GoogleFamily[]): string[] {
  return [...new Set(families.flatMap((family) => family.scripts))].sort();
}

/** The npm package that self-hosts a Google family, or undefined when Fontsource has none. */
export function googlePackage(family: GoogleFamily): string | undefined {
  return googleFontPackage(family)?.package;
}

/**
 * The stylesheet that previews a family from Google: its regular weight, and only the letters of
 * `text` when given, so a row of the list fetches a few kilobytes.
 */
export function googleStylesheetUrl(family: string, text?: string): string {
  const params = new URLSearchParams({ family, display: "swap" });
  if (text) params.set("text", text);
  return `https://fonts.googleapis.com/css2?${params.toString()}`;
}
