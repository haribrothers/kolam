import { fileURLToPath } from "node:url";
import { readEffectDocs } from "@internal/registry-build/effect-items";
import { describe, expect, it } from "vitest";
import {
  componentEffectCards,
  componentEffectPagesFor,
  componentEffectTags,
  glassLookEffects,
} from "./component-effects";
import type { RegistryItem } from "./registry-items";

const effectsDir = fileURLToPath(new URL("../../../../packages/ui/effects", import.meta.url));
const docs = await readEffectDocs(effectsDir);
const doc = (name: string) => {
  const found = docs.find((each) => each.name === name);
  if (!found) throw new Error(`no ${name}`);
  return found;
};

const served = (name: string): RegistryItem =>
  ({ name, kind: "effect", version: "0.1.0", title: name, status: "internal" }) as RegistryItem;

describe("US-MOT-18 glass refraction and specular on the site", () => {
  it("gives each its page once the served registry lists it", () => {
    const pages = componentEffectPagesFor(
      docs,
      ["ripple", "glass-refraction", "specular"].map(served),
    );
    expect(pages.map((page) => page.name).sort()).toEqual([
      "glass-refraction",
      "ripple",
      "specular",
    ]);
    expect(componentEffectPagesFor(docs, [served("ripple")]).map((page) => page.name)).toEqual([
      "ripple",
    ]);
  });

  it("tags glass refraction Chromium and Glass look, and specular every browser and Glass look", () => {
    expect(componentEffectTags(doc("glass-refraction"), true)).toEqual([
      "Component effect",
      "Free",
      "Chromium",
      "Glass look",
    ]);
    expect(componentEffectTags(doc("specular"), false)).toEqual([
      "Component effect",
      "All browsers",
      "Glass look",
    ]);
    expect(glassLookEffects).toEqual(["glass-refraction", "specular"]);
  });

  it("takes the page words from each effect's item", () => {
    const liquid = doc("glass-refraction");
    expect(liquid.summary).toBe(
      "Glass edges bend what is behind them, like the rim of a lens. Install it once and every glass dialog, popup, header and floating toolbar in the Glass look bends. Your component files don't change.",
    );
    expect(liquid.reducedMotion).toBe(
      "Refraction doesn't move, so it stays on. Only the moving highlight changes: it stops following the pointer.",
    );
    expect(liquid.browsers).toContain("Safari and Firefox can't use an SVG filter");
    expect(liquid.howItWorks).toHaveLength(2);
    expect(liquid.accessibility).toHaveLength(2);
    expect(doc("specular").reducedMotion).toBe(
      "The light stays still at the top-left edge of each glass layer and card. It doesn't follow the pointer.",
    );
  });

  it("gives both short card lines of their own", () => {
    const cards = componentEffectCards(docs);
    expect(cards.find((card) => card.name === "glass-refraction")).toMatchObject({
      title: "Glass refraction",
      description: "Glass edges bend what is behind them.",
      soon: false,
    });
    expect(cards.find((card) => card.name === "specular")).toMatchObject({
      title: "Specular",
      description: "A soft light follows the pointer on glass.",
      soon: false,
    });
  });
});
