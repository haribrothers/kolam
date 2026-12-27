import type { EffectDoc } from "@internal/registry-build/effect-items";
import type { RegistryItem } from "./registry-items.ts";

/**
 * Component effects: add-ons that attach to every component of a kind through its slot, such as
 * ripple on buttons. Each one the served registry lists gets a page at `/interactions/<name>`, a
 * card in the "Component effects" section there and a line in its menu. The ones still to
 * come are shown there marked "Soon", with no page.
 */

/** What one component effect's page shows, recorded before the build (scripts/component-docs.ts). */
export interface ComponentEffectPage extends EffectDoc {
  /** The code that turns it on, as a project's layout writes it. */
  usage: string;
  /** "Writes `lib/effects/ripple.ts` … then prints the line to add:", code between backticks. */
  installNote: string;
  /** The line `kolam add` prints, code between backticks. */
  printedLine: string;
  /** "Write your own": the sentence above the code, the code, and the sentence under it. */
  own: { lead: string; code: string; note: string };
}

/**
 * The pages of the effects in a registry index: one per effect the index lists, with the index's
 * status. Effects the index leaves out (not released on production) get no page.
 */
export function componentEffectPagesFor<T extends Pick<EffectDoc, "name" | "status">>(
  docs: readonly T[],
  index: readonly Pick<RegistryItem, "name" | "kind" | "status">[],
): T[] {
  const served = new Map(
    index.filter((item) => item.kind === "effect").map((item) => [item.name, item]),
  );
  return docs.flatMap((doc) => {
    const item = served.get(doc.name);
    return item ? [{ ...doc, status: item.status }] : [];
  });
}

/** A card of the gallery's "Component effects" section. */
export interface ComponentEffectCard {
  name: string;
  title: string;
  /** What it does, in one short sentence. */
  description: string;
  /** "Reduced motion: no ink; the pressed look stays." */
  reducedMotion: string;
  /** "Every modern browser." */
  browsers: string;
  /** Not out yet: the card and its menu line are marked "Soon" and open nothing. */
  soon: boolean;
}

/** The short lines on the cards of the effects that are out. A page's own text is longer. */
const cardLines: Readonly<Record<string, Omit<ComponentEffectCard, "name" | "title" | "soon">>> = {
  ripple: {
    description: "Ink spreads from where you press a button.",
    reducedMotion: "Reduced motion: no ink; the pressed look stays.",
    browsers: "Every modern browser.",
  },
  "glass-refraction": {
    description: "Glass edges bend what is behind them.",
    reducedMotion: "Reduced motion: unchanged; refraction doesn't move.",
    browsers: "Chromium; other browsers keep frosted glass.",
  },
  specular: {
    description: "A soft light follows the pointer on glass.",
    reducedMotion: "Reduced motion: the light rests at the top-left edge.",
    browsers: "Every modern browser.",
  },
  magnetic: {
    description: "Buttons drift toward the pointer and spring back.",
    reducedMotion: "Reduced motion: nothing moves.",
    browsers: "Every modern browser; off on touch screens.",
  },
  shine: {
    description: "A sheen passes across a primary button on hover or focus.",
    reducedMotion: "Reduced motion: no sheen.",
    browsers: "Every modern browser.",
  },
  "focus-glow": {
    description: "A soft accent glow spreads round the focus ring.",
    reducedMotion: "Reduced motion: the glow shows still.",
    browsers: "Every modern browser.",
  },
  "click-burst": {
    description: "Short lines burst from where a button is pressed.",
    reducedMotion: "Reduced motion: no lines.",
    browsers: "Every modern browser.",
  },
  "edge-blur": {
    description: "Scroll edges fade and blur while there is more to see.",
    reducedMotion: "Reduced motion: a still fade, no blur.",
    browsers: "Every modern browser; a plain fade without backdrop-filter.",
  },
};

/**
 * The order the gallery and the menu list component effects in: ripple, then the glass ones. An
 * effect not named here follows them, by title.
 */
const order = [
  "ripple",
  "glass-refraction",
  "specular",
  "magnetic",
  "shine",
  "focus-glow",
  "click-burst",
  "edge-blur",
];

/**
 * The component effects still to come, in the order the gallery and the menu list them, marked
 * "Soon". None at the moment: every one specified so far is out.
 */
export const soonComponentEffects: readonly ComponentEffectCard[] = [];

/** The component effects that draw only in the Glass look; their pages are tagged "Glass look". */
export const glassLookEffects: readonly string[] = ["glass-refraction", "specular"];

const firstSentence = (text: string) => text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text;

/** The section's cards: the effects that are out, in their order, then the ones to come. */
export function componentEffectCards(
  pages: readonly Pick<EffectDoc, "name" | "title" | "summary" | "reducedMotion" | "browsers">[],
): ComponentEffectCard[] {
  const rank = (name: string) => (order.includes(name) ? order.indexOf(name) : order.length);
  const live = [...pages]
    .sort((a, b) => rank(a.name) - rank(b.name) || a.title.localeCompare(b.title))
    .map((page): ComponentEffectCard => {
      const lines = cardLines[page.name] ?? {
        description: firstSentence(page.summary),
        reducedMotion: `Reduced motion: ${firstSentence(page.reducedMotion).replace(/^./, (first) => first.toLowerCase())}`,
        browsers: firstSentence(page.browsers),
      };
      return { name: page.name, title: page.title, ...lines, soon: false };
    });
  const out = new Set(live.map((card) => card.name));
  return [...live, ...soonComponentEffects.filter((card) => !out.has(card.name))];
}

/** "1 effect · 2 soon": only the effects that are out count as effects. */
export function componentEffectCount(cards: readonly Pick<ComponentEffectCard, "soon">[]): string {
  const soon = cards.filter((card) => card.soon).length;
  const live = cards.length - soon;
  return [
    `${live} ${live === 1 ? "effect" : "effects"}`,
    ...(soon > 0 ? [`${soon} soon`] : []),
  ].join(" · ");
}

/** The id of the section in the gallery, and of the group in the effect menu. */
export const componentEffectsId = "component-effects";

/**
 * The effect menu's "Component effects" group: the effects that are out as links, then the ones
 * to come, which are not links. No group while none is out.
 */
export function componentEffectNavGroup(
  cards: readonly Pick<ComponentEffectCard, "name" | "title" | "soon">[],
): { id: string; label: string; items: { name: string; title: string; soon?: boolean }[] }[] {
  if (!cards.some((card) => !card.soon)) return [];
  return [
    {
      id: componentEffectsId,
      label: "Component effects",
      items: cards.map(({ name, title, soon }) => ({ name, title, ...(soon ? { soon } : {}) })),
    },
  ];
}

const engineNames = { chromium: "Chromium", gecko: "Firefox", webkit: "Safari" } as const;

/**
 * The tags under a component effect's lead: what it is, "Free" once pricing ships, the browsers
 * it runs in ("All browsers" unless it names engines, such as "Chromium") and "Glass look" for an
 * effect that draws only there.
 */
export function componentEffectTags(
  page: Pick<EffectDoc, "name" | "engines">,
  pricingShipped: boolean,
): string[] {
  return [
    "Component effect",
    ...(pricingShipped ? ["Free"] : []),
    page.engines?.length
      ? page.engines.map((engine) => engineNames[engine]).join(", ")
      : "All browsers",
    ...(glassLookEffects.includes(page.name) ? ["Glass look"] : []),
  ];
}

/** The sections of a component effect's page, in order, as "On this page" lists them. */
export const componentEffectSections = [
  { id: "playground", title: "Playground" },
  { id: "installation", title: "Installation" },
  { id: "how-it-works", title: "How it works" },
  { id: "reduced-motion", title: "Reduced motion" },
  { id: "browsers", title: "Browsers" },
  { id: "write-your-own", title: "Write your own" },
  { id: "accessibility", title: "Accessibility" },
] as const;

/** Text with code between backticks, as parts: every second part is code. */
export function codeParts(text: string): { text: string; code: boolean }[] {
  return text
    .split("`")
    .map((part, index) => ({ text: part, code: index % 2 === 1 }))
    .filter((part) => part.text !== "");
}
