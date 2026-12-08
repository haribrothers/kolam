import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { effectHref, galleryEffects, maxPlaying, startAt } from "./effects-gallery";

/** The effect's registry item, as the ui package declares it. */
function item(name: string): { title: string; meta?: { family?: string } } {
  const file = fileURLToPath(
    new URL(`../../../../packages/ui/src/${name}/item.json`, import.meta.url),
  );
  return JSON.parse(readFileSync(file, "utf8"));
}

describe("US-MOT-11 the effects gallery", () => {
  it("has a card for each effect, named and grouped as its registry item", () => {
    expect(galleryEffects.map((effect) => effect.name)).toEqual([
      "pulli-field",
      "marquee",
      "spotlight-card",
      "text-shimmer",
      "number-ticker",
      "typewriter",
    ]);
    for (const effect of galleryEffects) {
      const declared = item(effect.name);
      expect(effect.title).toBe(declared.title);
      expect(effect.family).toBe(declared.meta?.family);
      expect(effect.description).toMatch(/^[A-Z].+\.$/);
    }
  });

  it("opens an effect's component page, which has its install command", () => {
    expect(effectHref("marquee")).toBe("/docs/components/marquee");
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
