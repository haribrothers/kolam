import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { indexEntries } from "./components/index-model";
import { categoryNavGroups, familyNavGroups, isEffectPage } from "./components/page-nav";
import { effectHref, galleryEffects, maxPlaying, startAt } from "./effects-gallery";
import { isEffect, itemPageUrl, type RegistryItem } from "./registry-items";
import { searchDocuments } from "./search-index";

const uiSrc = fileURLToPath(new URL("../../../../packages/ui/src/", import.meta.url));

/** An item as the ui package declares it. */
function item(name: string): {
  name: string;
  title: string;
  meta?: { family?: string; group?: string; category?: string; keywords?: string[] };
} {
  const file = fileURLToPath(
    new URL(`../../../../packages/ui/src/${name}/item.json`, import.meta.url),
  );
  return JSON.parse(readFileSync(file, "utf8"));
}

/** Pages as the build records them: the effects, and a few components for contrast. */
const pages = [...galleryEffects.map((effect) => effect.name), "button", "dialog", "spinner"].map(
  (name) => {
    const declared = item(name);
    return {
      name,
      title: declared.title,
      category: declared.meta?.category,
      family: declared.meta?.family,
      group: declared.meta?.group,
      keywords: [],
      primitives: ["base-ui"],
    };
  },
);

const registryItem = (name: string): RegistryItem => {
  const declared = item(name);
  return {
    name,
    title: declared.title,
    kind: "component",
    version: "0.1.0",
    status: "internal",
    pro: false,
    meta: declared.meta ?? {},
  };
};

describe("US-MOT-11 the effects gallery", () => {
  it("has a card for each effect, named and grouped as its registry item", () => {
    expect(galleryEffects.map((effect) => effect.name).sort()).toEqual(
      readdirSync(uiSrc, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && item(entry.name).meta?.family !== undefined)
        .map((entry) => entry.name),
    );
    for (const effect of galleryEffects) {
      const declared = item(effect.name);
      expect(effect.title).toBe(declared.title);
      expect(effect.family).toBe(declared.meta?.family);
      expect(effect.group).toBe(declared.meta?.group);
      expect(effect.description).toMatch(/^[A-Z].+\.$/);
    }
  });

  it("opens the item's own page, under Effects, Backgrounds or Interactions by its family", () => {
    expect(galleryEffects.map(effectHref)).toEqual(
      expect.arrayContaining([
        "/backgrounds/pulli-field",
        "/effects/marquee",
        "/effects/glow-card",
        "/effects/text-shimmer",
        "/effects/number-roll",
        "/effects/typewriter",
        "/interactions/kolam-spinner",
        "/interactions/kolam-check",
        "/interactions/kolam-pattern",
      ]),
    );
    for (const effect of galleryEffects)
      expect(itemPageUrl(item(effect.name))).toBe(effectHref(effect));
    expect(itemPageUrl(item("button"))).toBe("/docs/components/button");
  });

  it("keeps every effect out of the component index and the component menu", () => {
    for (const effect of galleryEffects) {
      expect(isEffect(item(effect.name))).toBe(true);
      expect(isEffectPage(pages.find((page) => page.name === effect.name) ?? {})).toBe(true);
    }
    expect(isEffect(item("button"))).toBe(false);
    const menu = categoryNavGroups(pages).flatMap((group) => group.items.map((i) => i.name));
    expect(menu.sort()).toEqual(["button", "dialog", "spinner"]);
    expect(indexEntries(pages.filter((page) => !isEffectPage(page))).map((e) => e.name)).toEqual(
      expect.not.arrayContaining(galleryEffects.map((effect) => effect.name)),
    );
  });

  it("lists the effects, not the components, in an effect page's menu, by family", () => {
    const groups = familyNavGroups(pages, "effects");
    expect(groups.map((group) => group.label)).toEqual([
      "Text",
      "Cards",
      "Carousels",
      "Scroll",
      "Pointer",
      "Navigation",
      "Showpieces",
    ]);
    const everywhere = (["effects", "backgrounds", "interactions"] as const).flatMap((page) =>
      familyNavGroups(pages, page),
    );
    expect(everywhere.flatMap((group) => group.items.map((i) => i.name)).sort()).toEqual(
      galleryEffects.map((effect) => effect.name).sort(),
    );
    expect(groups[0]?.items.map((i) => i.title)).toEqual([
      "Colour flow text",
      "Flap board",
      "Focus text",
      "Kolam underline",
      "Layered text",
      "Number roll",
      "Scroll text reveal",
      "Split reveal",
      "Text along path",
      "Text decode",
      "Text drop",
      "Text ring",
      "Text shimmer",
      "Text trace",
      "Typewriter",
      "Variable text",
      "Word cycle",
    ]);
  });

  it("finds an effect in search at its own page, under Effects and its family", () => {
    const items = [registryItem("marquee"), registryItem("button")];
    const staging = searchDocuments({
      docs: [],
      items,
      phaseContext: { shippedPhase: 1 },
      environment: "staging",
    });
    expect(staging.map(({ url, path }) => ({ url, path }))).toEqual([
      { url: "/docs/components/button", path: "Components / Inputs & forms" },
      { url: "/effects/marquee", path: "Effects / Carousels" },
    ]);
    // Production links no effect page before phase 3 ships.
    const production = (shippedPhase: 2 | 3) =>
      searchDocuments({
        docs: [],
        items,
        phaseContext: { shippedPhase },
        environment: "production",
      })
        .map((doc) => doc.url)
        .sort();
    expect(production(2)).toEqual(["/docs/components/button"]);
    expect(production(3)).toEqual(["/docs/components/button", "/effects/marquee"]);
  });

  it("plays at most six previews, each once half of it shows", () => {
    expect(maxPlaying).toBe(6);
    expect(startAt).toBe(0.5);
  });

  it("names no plan or price on the cards", () => {
    const words = galleryEffects.map((effect) => `${effect.title} ${effect.description}`).join(" ");
    expect(words).not.toMatch(/\b(pro|free|price|plan)\b|[$€£₹]/i);
  });
});
