import {
  type EffectFamily,
  type LibraryPageId,
  libraryItemUrl,
  libraryPageOf,
} from "./motion-library.ts";

/**
 * The cards of the Effects, Backgrounds and Interactions pages: each item's name, the line under
 * it and its family. A card opens the item's page, which has its install command.
 */

export interface GalleryEffect {
  /** The registry item: `npx kolamui add <name>`. */
  name: string;
  title: string;
  description: string;
  family: EffectFamily;
  /** A background's group. */
  group?: string;
}

export const galleryEffects: GalleryEffect[] = [
  {
    name: "pulli-field",
    title: "Pulli field",
    description: "A kolam dot grid that ripples in waves behind a section.",
    family: "backgrounds",
    group: "dots-grids",
  },
  {
    name: "marquee",
    title: "Marquee",
    description: "Logos that loop past and pause under the pointer or focus.",
    family: "carousels",
  },
  {
    name: "glow-card",
    title: "Glow card",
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
    name: "number-roll",
    title: "Number roll",
    description: "Digits roll to a new value and announce it once.",
    family: "text",
  },
  {
    name: "typewriter",
    title: "Typewriter",
    description: "Types a line one character at a time, with a caret.",
    family: "text",
  },
  {
    name: "kolam-spinner",
    title: "Kolam spinner",
    description: "A kolam loop traces around its dots while something loads.",
    family: "feedback",
  },
  {
    name: "kolam-check",
    title: "Kolam check",
    description: "The kolam loop draws, then a check mark, when a task is done.",
    family: "feedback",
  },
  {
    name: "kolam-pattern",
    title: "Kolam pattern",
    description:
      "Lotus, sikku and wave patterns that trace once, or stop part way for empty states.",
    family: "feedback",
  },
];

/** The cards of one page. Component effects have cards of their own on Interactions. */
export function galleryEffectsOn(page: LibraryPageId): GalleryEffect[] {
  return galleryEffects.filter((effect) => libraryPageOf(effect.family).id === page);
}

/** Where a card goes: the item's page. */
export function effectHref({ name, family }: Pick<GalleryEffect, "name" | "family">): string {
  return libraryItemUrl(name, family);
}

/** The most previews that play at once; the rest hold their still frame. */
export const maxPlaying = 6;

/** How much of a preview must show before it starts. */
export const startAt = 0.5;
