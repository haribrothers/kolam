/**
 * The effects gallery's cards: each effect's name, the line under it and its family. A card opens
 * the effect's component page, which has its install command.
 */

export type EffectFamily = "text" | "backgrounds" | "cards" | "carousels";

export const effectFamilyTitles: Record<EffectFamily, string> = {
  text: "Text",
  backgrounds: "Backgrounds",
  cards: "Cards",
  carousels: "Carousels",
};

export interface GalleryEffect {
  /** The registry item: `npx kolamui add <name>`. */
  name: string;
  title: string;
  description: string;
  family: EffectFamily;
}

export const galleryEffects: GalleryEffect[] = [
  {
    name: "pulli-field",
    title: "Pulli field",
    description: "A kolam dot grid that ripples in waves behind a section.",
    family: "backgrounds",
  },
  {
    name: "marquee",
    title: "Marquee",
    description: "Logos that loop past and pause under the pointer or focus.",
    family: "carousels",
  },
  {
    name: "spotlight-card",
    title: "Spotlight card",
    description: "A soft glow that follows the pointer across a card.",
    family: "cards",
  },
  {
    name: "text-shimmer",
    title: "Text shimmer",
    description: "A sheen sweeps across a headline that stays readable.",
    family: "text",
  },
  {
    name: "number-ticker",
    title: "Number ticker",
    description: "Digits roll to a new value and announce it once.",
    family: "text",
  },
  {
    name: "typewriter",
    title: "Typewriter",
    description: "Types a line one character at a time, with a caret.",
    family: "text",
  },
];

/** Where a card goes: the effect's component page. */
export function effectHref(name: string): string {
  return `/docs/components/${name}`;
}

/** The most previews that play at once; the rest hold their still frame. */
export const maxPlaying = 6;

/** How much of a preview must show before it starts. */
export const startAt = 0.5;
