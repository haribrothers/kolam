import { createRequire } from "node:module";
import { type FontLookup, type GoogleFamily, googleFontLookup } from "@kolamui/tokens";

let families: readonly GoogleFamily[] | undefined;
let lookup: FontLookup | undefined;

/**
 * Every Google Fonts family with its Fontsource package, from the list `@kolamui/tokens` ships.
 * It is read from that package on first use, so the CLI finds a family without the network and
 * doesn't carry the list in its own bundle.
 */
export function googleFamilies(): readonly GoogleFamily[] {
  families ??= createRequire(import.meta.url)(
    "@kolamui/tokens/google-fonts.json",
  ) as GoogleFamily[];
  return families;
}

/** Finds the package of a family outside the curated fonts in the Google Fonts list. */
export const fontLookup: FontLookup = (family) => {
  lookup ??= googleFontLookup(googleFamilies());
  return lookup(family);
};
