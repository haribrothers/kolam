import { effectUrl } from "./registry-items.ts";

/**
 * The effects gallery's cards: each effect's name, the line under it and its family. A card opens
 * the effect's page, which has its install command.
 */

export type EffectFamily =
  | "text"
  | "backgrounds"
  | "cards"
  | "carousels"
  | "scroll"
  | "pointer"
  | "feedback"
  | "component-effects";

/** Every family, in the order the gallery and the effect menu list them. */
export const effectFamilyTitles: Record<EffectFamily, string> = {
  text: "Text",
  backgrounds: "Backgrounds",
  cards: "Cards",
  carousels: "Carousels",
  scroll: "Scroll",
  pointer: "Pointer",
  feedback: "Feedback",
  "component-effects": "Component effects",
};

const sentenceCase = (word: string) =>
  word.replace(/-/g, " ").replace(/^./, (first) => first.toUpperCase());

/** The label of an effect's family (`meta.family`): "Text" for `text`. */
export function effectFamilyLabel(family: string): string {
  return (effectFamilyTitles as Readonly<Record<string, string>>)[family] ?? sentenceCase(family);
}

/** How a tag (`meta.tags`) reads on an effect's page: "3D" for `3d`, "Pointer" for `pointer`. */
export function effectTagLabel(tag: string): string {
  return tag === "3d" ? "3D" : sentenceCase(tag);
}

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

/** Where a card goes: the effect's page, `/effects/<name>`. */
export function effectHref(name: string): string {
  return effectUrl(name);
}

/** The most previews that play at once; the rest hold their still frame. */
export const maxPlaying = 6;

/** How much of a preview must show before it starts. */
export const startAt = 0.5;
