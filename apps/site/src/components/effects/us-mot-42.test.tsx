// @vitest-environment jsdom
import { tokens } from "@kolamui/tokens";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { type GalleryEffect, galleryEffectsOn } from "../../lib/effects-gallery";
import { componentMomentRows } from "../../lib/motion-docs";
import { momentDemos } from "./component-moments";
import { EffectsGallery } from "./effects-gallery";

beforeAll(() => {
  // jsdom has none of these; the gallery only needs them to exist.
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
beforeEach(() => window.history.replaceState(null, "", "/effects"));
afterEach(() => cleanup());

/** The page's own effects, one of them tagged as later items will be. */
const effects: GalleryEffect[] = galleryEffectsOn("effects").map((effect) =>
  effect.name === "glow-card" ? { ...effect, tags: ["pointer", "3d", "webgl"] } : effect,
);
const presets = [{ name: "tilt-in", title: "tilt-in", href: "/motion/tilt-in" }];
const elsewhere = [
  { name: "tilt-button", title: "Tilt button", page: "interactions" as const },
  { name: "tilt-field", title: "Tilt field", page: "backgrounds" as const },
];
const gallery = () =>
  render(
    <EffectsGallery page="effects" effects={effects} elsewhere={elsewhere} presets={presets} />,
  );
const shown = () =>
  screen.queryAllByTestId("effect-card").map((card) => card.getAttribute("data-effect"));
const search = () => screen.getByRole("searchbox", { name: "Search effects" });

describe("US-MOT-42 the filters", () => {
  it("narrow the cards to one family and write it in the address", () => {
    gallery();
    expect(screen.getByTestId("effect-count").textContent).toBe(`${effects.length} effects`);
    fireEvent.click(screen.getByRole("button", { name: "Cards" }));
    const cards = effects.filter((effect) => effect.family === "cards").map(({ name }) => name);
    expect(cards).toContain("glow-card");
    expect(shown()).toEqual(cards);
    expect(window.location.search).toBe("?family=cards");
    expect(screen.getByTestId("effect-count").textContent).toBe(
      `${cards.length} of ${effects.length} effects`,
    );
    fireEvent.click(screen.getByRole("button", { name: "All" }));
    expect(shown()).toHaveLength(effects.length);
    expect(window.location.search).toBe("");
    // The first test also loads the whole gallery, which takes seconds on a busy machine.
  }, 20_000);

  it("show only what is tagged 3D or WebGL with 3D only on", () => {
    gallery();
    fireEvent.click(screen.getByRole("switch", { name: "3D only" }));
    const deep = effects
      .filter((effect) => effect.tags?.some((tag) => tag === "3d" || tag === "webgl"))
      .map(({ name }) => name);
    expect(deep).toContain("glow-card");
    expect(shown()).toEqual(deep);
    expect(window.location.search).toBe("?3d=1");
  });

  it("find presets and matches on the other pages from the search box", () => {
    gallery();
    expect(screen.queryByTestId("found-presets")).toBeNull();
    fireEvent.change(search(), { target: { value: "tilt" } });
    expect(
      within(screen.getByTestId("found-presets"))
        .getByRole("link", { name: "tilt-in" })
        .getAttribute("href"),
    ).toBe("/motion/tilt-in");
    const also = screen.getByTestId("found-elsewhere");
    expect(also.textContent).toBe("Also 1 on Interactions and 1 on Backgrounds");
    expect(within(also).getByRole("link", { name: "Interactions" }).getAttribute("href")).toBe(
      "/interactions?q=tilt",
    );
  });

  it("say when nothing matches, and Clear filters brings everything back", () => {
    gallery();
    fireEvent.change(search(), { target: { value: "zebra" } });
    expect(shown()).toEqual([]);
    expect(screen.getByTestId("no-matches").textContent).toContain(
      'No effects match "zebra". Try another word or clear the filters.',
    );
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(shown()).toHaveLength(effects.length);
    expect(search()).toHaveProperty("value", "");
  });

  it("start from the address", () => {
    window.history.replaceState(null, "", "/effects?family=text&q=number");
    gallery();
    expect(shown()).toEqual(["number-roll"]);
  });
});

describe("US-MOT-42 the cards", () => {
  it("show the family, 3D and WebGL as tags, and never Free or Pro", () => {
    const { container } = gallery();
    const card = container.querySelector('[data-effect="glow-card"]');
    expect(
      [...(card?.querySelectorAll('[data-slot="effect-family"] > *') ?? [])].map(
        (tag) => tag.textContent,
      ),
    ).toEqual(["Cards", "3D", "WebGL"]);
    const words = screen.getAllByTestId("effect-card").map((each) => {
      const copy = each.cloneNode(true) as HTMLElement;
      copy.querySelector('[data-slot="effect-preview"]')?.remove();
      return copy.textContent ?? "";
    });
    for (const text of words) expect(text).not.toMatch(/\b(free|pro)\b/i);
  });

  it("put a headline and a lead marked data-quiet over every background", () => {
    const { container } = render(
      <EffectsGallery page="backgrounds" effects={galleryEffectsOn("backgrounds")} />,
    );
    const cards = container.querySelectorAll('[data-testid="effect-card"]');
    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) {
      const quiet = card.querySelector('[data-slot="effect-preview"] [data-quiet]');
      expect(quiet?.children.length, card.getAttribute("data-effect") ?? "").toBe(2);
    }
  });

  it("on Interactions are live: their controls work and sit in no link", () => {
    const { container } = render(
      <EffectsGallery page="interactions" effects={galleryEffectsOn("interactions")} />,
    );
    const card = (name: string) =>
      within(container.querySelector(`[data-effect="${name}"]`) as HTMLElement);
    for (const each of screen.getAllByTestId("effect-card")) {
      const controls = each.querySelectorAll('[data-slot="effect-preview"] button');
      expect(controls.length).toBeGreaterThan(0);
      for (const control of controls) expect(control.closest("a, [inert]")).toBeNull();
    }
    fireEvent.click(card("kolam-spinner").getByRole("button", { name: "Cancel" }));
    expect(card("kolam-spinner").getByRole("button", { name: "Publish theme" })).toBeDefined();
    fireEvent.click(card("kolam-pattern").getByRole("button", { name: "New project" }));
    expect(card("kolam-pattern").getByText("Your first project")).toBeDefined();
  });

  it("play at most six at once", () => {
    const many: GalleryEffect[] = Array.from({ length: 8 }, (_, index) => ({
      name: `effect-${index}`,
      title: `Effect ${index}`,
      description: "A line.",
      family: "text",
    }));
    const observers: ((
      entries: { isIntersecting: boolean; intersectionRatio: number }[],
    ) => void)[] = [];
    const before = globalThis.IntersectionObserver;
    globalThis.IntersectionObserver = class {
      constructor(callback: (typeof observers)[number]) {
        observers.push(callback);
      }
      observe() {}
      disconnect() {}
    } as unknown as typeof IntersectionObserver;
    render(<EffectsGallery page="effects" effects={many} />);
    act(() => {
      for (const notice of observers) notice([{ isIntersecting: true, intersectionRatio: 1 }]);
    });
    const cards = screen.getAllByTestId("effect-card");
    for (const each of cards) fireEvent.pointerOver(each, { pointerType: "mouse" });
    expect(cards.filter((each) => each.hasAttribute("data-playing"))).toHaveLength(6);
    globalThis.IntersectionObserver = before;
  });
});

describe("US-MOT-42 the component moments", () => {
  it("each have a demo, and no demo is for a moment that isn't one", () => {
    expect(Object.keys(momentDemos).sort()).toEqual(
      componentMomentRows(tokens, [])
        .map(({ name }) => name)
        .sort(),
    );
  });
});
