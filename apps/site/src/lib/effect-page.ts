import type { ComponentPageData } from "./components/page-data.ts";
import { effectTagLabel, libraryFamilyLabel, libraryPageOf } from "./motion-library.ts";

/**
 * Up to three other items: the same family first, then the rest of the page, then the rest of the
 * library, in the order given.
 */
export function relatedEffects<T extends Pick<ComponentPageData, "name" | "family">>(
  page: Pick<ComponentPageData, "name" | "family">,
  all: readonly T[],
): T[] {
  const rank = (other: T) => {
    if (other.family === page.family) return 0;
    return libraryPageOf(other.family) === libraryPageOf(page.family) ? 1 : 2;
  };
  return all
    .filter((other) => other.name !== page.name)
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, 3);
}

/**
 * The tags under an effect's lead: its family (a background's group), then its own tags ("3D", the input such as
 * "Pointer"). "Free" joins them once pricing ships.
 */
export function effectTags(
  page: Pick<ComponentPageData, "family" | "group" | "tags">,
  pricingShipped: boolean,
): string[] {
  return [
    ...[libraryFamilyLabel(page) ?? []].flat(),
    ...(page.tags ?? []).map(effectTagLabel),
    ...(pricingShipped ? ["Free"] : []),
  ];
}

/** "The glow stays centred." reads "Reduced motion: the glow stays centred." under the controls. */
export function reducedMotionLine(sentence: string): string {
  return `Reduced motion: ${sentence.charAt(0).toLowerCase()}${sentence.slice(1)}`;
}
