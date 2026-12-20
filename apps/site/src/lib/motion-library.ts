/**
 * The motion library's three item pages and the families they hold. An item's family
 * (`meta.family`) decides its page: backgrounds sit at `/backgrounds`, what your own components do
 * at `/interactions`, and what you place on a page at `/effects`. The presets are at `/motion`.
 */

export type EffectFamily =
  | "text"
  | "backgrounds"
  | "cards"
  | "carousels"
  | "scroll"
  | "pointer"
  | "navigation"
  | "showpieces"
  | "feedback"
  | "controls"
  | "component-effects";

export type LibraryPageId = "effects" | "backgrounds" | "interactions";

/** Every family, in the order its page and menu list it. */
export const effectFamilyTitles: Record<EffectFamily, string> = {
  text: "Text",
  cards: "Cards",
  carousels: "Carousels",
  scroll: "Scroll",
  pointer: "Pointer",
  navigation: "Navigation",
  showpieces: "Showpieces",
  backgrounds: "Backgrounds",
  "component-effects": "Component effects",
  feedback: "Feedback",
  controls: "Controls",
};

/** The groups backgrounds are sorted in (`meta.group`), in their page's order. */
export const backgroundGroupTitles = {
  "dots-grids": "Dots & grids",
  "light-colour": "Light & colour",
  shaders: "Flowing shaders",
  "kolam-originals": "Kolam originals",
} as const;

export interface LibraryPage {
  id: LibraryPageId;
  title: string;
  href: string;
  /** One item of the page, in a count: "1 effect". */
  one: string;
  /** Several, also in "No effects match …". */
  many: string;
  /** What the page's chips and menu divide it into, in order. */
  families: readonly { id: string; label: string }[];
}

const named = (titles: Readonly<Record<string, string>>, ids: readonly string[]) =>
  ids.map((id) => ({ id, label: titles[id] ?? id }));

/** The three pages, in the header menu's order. */
export const libraryPages: Readonly<Record<LibraryPageId, LibraryPage>> = {
  effects: {
    id: "effects",
    title: "Effects",
    href: "/effects",
    one: "effect",
    many: "effects",
    families: named(effectFamilyTitles, [
      "text",
      "cards",
      "carousels",
      "scroll",
      "pointer",
      "navigation",
      "showpieces",
    ]),
  },
  backgrounds: {
    id: "backgrounds",
    title: "Backgrounds",
    href: "/backgrounds",
    one: "background",
    many: "backgrounds",
    families: named(backgroundGroupTitles, Object.keys(backgroundGroupTitles)),
  },
  interactions: {
    id: "interactions",
    title: "Interactions",
    href: "/interactions",
    one: "interaction",
    many: "interactions",
    families: named(effectFamilyTitles, ["component-effects", "feedback", "controls"]),
  },
};

/** What decides where an item sits: its family and, for a background, its group. */
export interface LibraryPlace {
  family?: string | undefined;
  group?: string | undefined;
}

/** The page an item of a family is on. */
export function libraryPageOf(family: string | undefined): LibraryPage {
  if (family === "backgrounds") return libraryPages.backgrounds;
  return libraryPages.interactions.families.some(({ id }) => id === family)
    ? libraryPages.interactions
    : libraryPages.effects;
}

const sentenceCase = (word: string) =>
  word.replace(/-/g, " ").replace(/^./, (first) => first.toUpperCase());

/** What an item is listed under on its page: its group for a background, its family otherwise. */
export function libraryFamilyId({ family, group }: LibraryPlace): string | undefined {
  return family === "backgrounds" ? group : family;
}

/** The label of what an item is listed under: "Carousels", or "Dots & grids" for a background. */
export function libraryFamilyLabel(place: LibraryPlace): string | undefined {
  const id = libraryFamilyId(place);
  if (!id) return undefined;
  const known = libraryPageOf(place.family).families.find((family) => family.id === id);
  return known?.label ?? sentenceCase(id);
}

/** Where an item lives, as search and breadcrumbs name it: "Effects / Carousels". */
export function libraryPath(place: LibraryPlace): string {
  const label = libraryFamilyLabel(place);
  const { title } = libraryPageOf(place.family);
  return label ? `${title} / ${label}` : title;
}

/** An item's page: `/effects/<name>`, `/backgrounds/<name>` or `/interactions/<name>`. */
export function libraryItemUrl(name: string, family: string | undefined): string {
  return `${libraryPageOf(family).href}/${name}`;
}

/** How a tag (`meta.tags`) reads: "3D" for `3d`, "WebGL" for `webgl`, "Pointer" for `pointer`. */
export function effectTagLabel(tag: string): string {
  if (tag === "3d") return "3D";
  return tag === "webgl" ? "WebGL" : sentenceCase(tag);
}

/**
 * The pages that moved or took a new name, from their old address to the new one. Every one
 * answers with a permanent redirect that keeps the query string, and so does its Markdown copy.
 */
export const movedLibraryPages: Readonly<Record<string, string>> = {
  "/effects/pulli-field": "/backgrounds/pulli-field",
  "/effects/spotlight-card": "/effects/glow-card",
  "/effects/number-ticker": "/effects/number-roll",
  "/effects/ripple": "/interactions/ripple",
  "/effects/specular": "/interactions/specular",
  "/effects/kolam-spinner": "/interactions/kolam-spinner",
  "/effects/kolam-check": "/interactions/kolam-check",
  "/effects/kolam-pattern": "/interactions/kolam-pattern",
  "/effects/liquid-glass": "/interactions/glass-refraction",
  "/backgrounds/beam-lines": "/effects/beam-lines",
};

/** The playgrounds of pages that moved since their playground was published, which redirect the same way. */
export const movedPlaygrounds: Readonly<Record<string, string>> = {
  "/backgrounds/beam-lines/playground": "/effects/beam-lines/playground",
};
