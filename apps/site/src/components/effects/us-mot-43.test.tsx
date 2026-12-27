// @vitest-environment jsdom
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { MotionConfig } from "@kolamui/motion";
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { galleryEffects } from "../../lib/effects-gallery";
import { galleryScenes } from "./scenes/scenes";

// The tests run from the site's folder; jsdom gives modules a web address, not a file path.
const uiSrc = path.resolve(process.cwd(), "../../packages/ui/src");

/** The registry's effects: every item with an effect family, or of kind `effect`. */
const registryEffects = readdirSync(uiSrc)
  .filter((name) => statSync(path.join(uiSrc, name)).isDirectory())
  .map(
    (name) =>
      JSON.parse(readFileSync(path.join(uiSrc, name, "item.json"), "utf8")) as {
        name: string;
        kind: string;
        meta?: { family?: string };
      },
  )
  .filter((item) => item.meta?.family || item.kind === "effect")
  .map((item) => item.name)
  .sort();

beforeAll(() => {
  // jsdom has neither; the effects only need them to exist.
  globalThis.IntersectionObserver ??= class {
    observe() {}
    disconnect() {}
    unobserve() {}
    takeRecords() {
      return [];
    }
    root = null;
    rootMargin = "";
    thresholds = [];
  } as unknown as typeof IntersectionObserver;
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
});
afterEach(() => cleanup());

describe("US-MOT-43 every effect has a gallery scene", () => {
  it("finds the effects in the registry", () => {
    expect(registryEffects.length).toBeGreaterThan(0);
  });

  it.each(registryEffects)("%s has a card and a scene in the gallery", (name) => {
    expect(galleryEffects.map((effect) => effect.name)).toContain(name);
    expect(galleryScenes[name], `${name} has no gallery scene`).toBeDefined();
    expect(galleryScenes[name]?.plays).toBeGreaterThan(0);
  });

  it.each(registryEffects)(
    "%s's poster frame shows the real effect, still at its final state",
    (name) => {
      const Scene = galleryScenes[name]?.Scene;
      if (!Scene) throw new Error(`${name} has no gallery scene`);
      const { container } = render(
        <MotionConfig reducedMotion="always">
          <Scene playing={false} />
        </MotionConfig>,
      );
      const effect = container.querySelector(
        // An effect built on the card keeps the card's slot and names itself beside it.
        `[data-slot="${name}"], [data-slot="card"][data-card="${name}"]`,
      );
      expect(effect, `${name}'s scene doesn't use its component`).not.toBeNull();
      if (effect?.hasAttribute("data-motion-essential")) {
        // Essential motion keeps going (slower) when motion is reduced, so the poster pauses it.
        expect(effect.closest("[data-poster]"), `${name} isn't held by the poster`).not.toBeNull();
      } else {
        expect(effect).toHaveProperty("dataset.still", "");
      }
    },
  );

  it("plays an essential effect once its card plays", () => {
    const Scene = galleryScenes["kolam-spinner"]?.Scene;
    if (!Scene) throw new Error("kolam-spinner has no gallery scene");
    const { container } = render(
      <MotionConfig reducedMotion="user">
        <Scene playing />
      </MotionConfig>,
    );
    expect(container.querySelector("[data-poster]")).toBeNull();
  });

  it("has no scene for an effect the registry doesn't have", () => {
    expect(Object.keys(galleryScenes).sort()).toEqual(registryEffects);
  });
});
