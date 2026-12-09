import { fileURLToPath } from "node:url";
import { readEffectDocs } from "@internal/registry-build/effect-items";
import { describe, expect, it } from "vitest";
import {
  codeParts,
  componentEffectCards,
  componentEffectCount,
  componentEffectNavGroup,
  componentEffectPagesFor,
  componentEffectSections,
  componentEffectTags,
  soonComponentEffects,
} from "./component-effects";
import { itemTypes } from "./item-types";
import { effectItems, itemPageUrl, type RegistryItem } from "./registry-items";
import { searchDocuments } from "./search-index";

const effectsDir = fileURLToPath(new URL("../../../../packages/ui/effects", import.meta.url));
const docs = await readEffectDocs(effectsDir);

/** Ripple as the registry index lists it. */
const rippleItem: RegistryItem = {
  name: "ripple",
  kind: "effect",
  version: "0.1.0",
  title: "Ripple",
  status: "internal",
  summary: "Ink spreads from where you press a button.",
  meta: { family: "component-effects", keywords: ["press", "ink"] },
} as RegistryItem;

describe("US-MOT-17 component effects on the site", () => {
  it("gives a page to each effect the served registry lists, and to no other", () => {
    expect(componentEffectPagesFor(docs, [rippleItem]).map((page) => page.name)).toEqual([
      "ripple",
    ]);
    expect(componentEffectPagesFor(docs, [])).toEqual([]);
    // A component of the same name is not the effect.
    expect(componentEffectPagesFor(docs, [{ ...rippleItem, kind: "component" }])).toEqual([]);
    expect(componentEffectPagesFor(docs, [{ ...rippleItem, status: "stable" }])[0]?.status).toBe(
      "stable",
    );
  });

  it("lists ripple first, then liquid glass and specular marked soon", () => {
    const cards = componentEffectCards(docs);
    expect(cards.map((card) => [card.name, card.soon])).toEqual([
      ["ripple", false],
      ["liquid-glass", true],
      ["specular", true],
    ]);
    expect(cards[0]).toMatchObject({
      title: "Ripple",
      description: "Ink spreads from where you press a button.",
      reducedMotion: "Reduced motion: no ink; the pressed look stays.",
      browsers: "Every modern browser.",
    });
    for (const card of cards) {
      expect(card.reducedMotion).toMatch(/^Reduced motion: /);
      expect(card.browsers).not.toBe("");
    }
  });

  it("drops an effect from the ones to come once it is out", () => {
    const out = { ...docs[0], name: "specular", title: "Specular" } as (typeof docs)[number];
    const cards = componentEffectCards([...docs, out]);
    expect(cards.map((card) => [card.name, card.soon])).toEqual([
      ["ripple", false],
      ["specular", false],
      ["liquid-glass", true],
    ]);
    // An effect without short lines of its own takes the first sentence of its page's text.
    expect(cards[1]?.description).toBe(
      "Ink spreads from where you press a button, in the button's own text colour.",
    );
    expect(cards[1]?.reducedMotion).toBe("Reduced motion: no ripple plays.");
  });

  it("counts only the effects that are out as effects", () => {
    expect(componentEffectCount(componentEffectCards(docs))).toBe("1 effect · 2 soon");
    expect(componentEffectCount(soonComponentEffects)).toBe("0 effects · 2 soon");
    expect(componentEffectCount([{ soon: false }, { soon: false }])).toBe("2 effects");
  });

  it("puts a Component effects group in the effect menu, the ones to come not linked", () => {
    expect(componentEffectNavGroup(componentEffectCards(docs))).toEqual([
      {
        id: "component-effects",
        label: "Component effects",
        items: [
          { name: "ripple", title: "Ripple" },
          { name: "liquid-glass", title: "Liquid glass", soon: true },
          { name: "specular", title: "Specular", soon: true },
        ],
      },
    ]);
    expect(componentEffectNavGroup(soonComponentEffects)).toEqual([]);
  });

  it("tags an effect's page with what it is and its browsers, and Free once pricing ships", () => {
    expect(componentEffectTags({}, false)).toEqual(["Component effect", "All browsers"]);
    expect(componentEffectTags({}, true)).toEqual(["Component effect", "Free", "All browsers"]);
    expect(componentEffectTags({ engines: ["chromium"] }, false)).toEqual([
      "Component effect",
      "Chromium only",
    ]);
  });

  it("has the page's sections in order, with no props", () => {
    expect(componentEffectSections.map((section) => section.title)).toEqual([
      "Playground",
      "Installation",
      "How it works",
      "Reduced motion",
      "Browsers",
      "Write your own",
      "Accessibility",
    ]);
  });

  it("splits text into words and code", () => {
    expect(codeParts("Take it out of `effects`, or unmount `ThemeProvider`.")).toEqual([
      { text: "Take it out of ", code: false },
      { text: "effects", code: true },
      { text: ", or unmount ", code: false },
      { text: "ThemeProvider", code: true },
      { text: ".", code: false },
    ]);
    expect(codeParts("`kolam check` warns")).toEqual([
      { text: "kolam check", code: true },
      { text: " warns", code: false },
    ]);
  });

  it("finds ripple in search at /effects/ripple where effect pages are built", () => {
    expect(effectItems([rippleItem]).map((item) => item.name)).toEqual(["ripple"]);
    expect(itemPageUrl(rippleItem)).toBe("/effects/ripple");
    const staging = searchDocuments({ docs: [], items: [rippleItem], environment: "staging" });
    expect(staging).toEqual([
      expect.objectContaining({
        url: "/effects/ripple",
        title: "Ripple",
        path: "Effects / Component effects",
        aliases: ["ripple", "press", "ink"],
      }),
    ]);
    expect(searchDocuments({ docs: [], items: [rippleItem], environment: "production" })).toEqual(
      [],
    );
  });

  it("describes the effect kind in the publishing guide", () => {
    expect(itemTypes().find((type) => type.kind === "effect")?.description).toContain(
      "lib/effects",
    );
  });
});
