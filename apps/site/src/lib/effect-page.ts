import type { ComponentPageData } from "./components/page-data.ts";
import { effectFamilyLabel, effectTagLabel } from "./effects-gallery.ts";

/** Up to three other effects: the same family first, then the rest, in the order given. */
export function relatedEffects<T extends Pick<ComponentPageData, "name" | "family">>(
  page: Pick<ComponentPageData, "name" | "family">,
  all: readonly T[],
): T[] {
  const others = all.filter((other) => other.name !== page.name);
  return [
    ...others.filter((other) => other.family === page.family),
    ...others.filter((other) => other.family !== page.family),
  ].slice(0, 3);
}

/**
 * The tags under an effect's lead: its family, then its own tags ("3D", the input such as
 * "Pointer"). "Free" joins them once pricing ships.
 */
export function effectTags(
  page: Pick<ComponentPageData, "family" | "tags">,
  pricingShipped: boolean,
): string[] {
  return [
    ...(page.family ? [effectFamilyLabel(page.family)] : []),
    ...(page.tags ?? []).map(effectTagLabel),
    ...(pricingShipped ? ["Free"] : []),
  ];
}

/** "The glow stays centred." reads "Reduced motion: the glow stays centred." under the controls. */
export function reducedMotionLine(sentence: string): string {
  return `Reduced motion: ${sentence.charAt(0).toLowerCase()}${sentence.slice(1)}`;
}
