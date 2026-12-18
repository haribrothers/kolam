// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { componentEffectNavGroup } from "../../lib/component-effects";
import { galleryEffectsOn } from "../../lib/effects-gallery";
import { GroupedNav } from "../components-docs/grouped-nav";
import { componentEffectPlaygrounds } from "./component-effect-playgrounds";
import { EffectsGallery } from "./effects-gallery";

const cards = [
  {
    name: "ripple",
    title: "Ripple",
    description: "Ink spreads from where you press a button.",
    reducedMotion: "Reduced motion: no ink; the pressed look stays.",
    browsers: "Every modern browser.",
    soon: false,
  },
  // An effect still to come: every one specified so far is out, so the tests make one up.
  {
    name: "glow",
    title: "Glow",
    description: "A glow spreads around a focused field.",
    reducedMotion: "Reduced motion: the glow shows without growing.",
    browsers: "Every modern browser.",
    soon: true,
  },
];
const [, ...soonCards] = cards;
const effects = galleryEffectsOn("interactions");

beforeAll(() => {
  // jsdom has neither; the gallery only needs them to exist.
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
    // A wide window, where the rail sits beside the stage.
    matches: query === "(min-width: 640px)",
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
  Element.prototype.scrollIntoView ??= () => {};
});
afterEach(() => cleanup());

describe("US-MOT-17 the gallery's Component effects section", () => {
  it("links ripple's page from its card, and marks an effect still to come Soon, with no link", () => {
    render(<EffectsGallery page="interactions" effects={effects} componentEffects={cards} />);
    const section = screen.getByTestId("component-effects");
    expect(within(section).getByRole("heading", { level: 2 }).textContent).toBe(
      "Component effects",
    );
    expect(screen.getByTestId("component-effect-count").textContent).toBe("1 effect · 1 soon");
    const shown = within(section).getAllByTestId("component-effect-card");
    expect(shown.map((card) => card.getAttribute("data-effect"))).toEqual(["ripple", "glow"]);
    const [ripple, ...soon] = shown;
    const link = within(ripple as HTMLElement).getByRole("link", { name: "Ripple" });
    expect(link.getAttribute("href")).toBe("/interactions/ripple");
    expect(ripple?.querySelector('[data-slot="soon"]')).toBeNull();
    for (const card of soon) {
      expect(card.tagName).toBe("DIV");
      expect(card.querySelector("a")).toBeNull();
      expect(card.closest("a")).toBeNull();
      expect(card.querySelector('[data-slot="soon"]')?.textContent).toBe("Soon");
    }
    for (const card of shown) {
      expect(card.querySelector('[data-slot="effect-reduced-motion"]')?.textContent).toMatch(
        /^Reduced motion: /,
      );
      expect(card.querySelector('[data-slot="effect-browsers"]')?.textContent).not.toBe("");
    }
  });

  it("shows ripple's card as a real Save changes button, with no ink at rest", () => {
    render(<EffectsGallery page="interactions" effects={effects} componentEffects={cards} />);
    const ripple = screen
      .getAllByTestId("component-effect-card")
      .find((card) => card.getAttribute("data-effect") === "ripple");
    const button = ripple?.querySelector('[data-slot="button"]');
    expect(button?.textContent).toBe("Save changes");
    // The card is live: its button takes the pointer and the keyboard, and sits in no link.
    expect(button?.tagName).toBe("BUTTON");
    expect(button?.closest("a")).toBeNull();
    expect(ripple?.querySelector('[data-slot="effect-preview"]')?.hasAttribute("inert")).toBe(
      false,
    );
    expect(ripple?.hasAttribute("data-playing")).toBe(false);
    expect(ripple?.querySelector('[data-slot="ripple-ink"]')).toBeNull();
  });

  it("keeps the effects count for the effects, and leaves the section out while none is out", () => {
    render(<EffectsGallery page="interactions" effects={effects} componentEffects={soonCards} />);
    expect(screen.queryByTestId("component-effects")).toBeNull();
    expect(screen.getByTestId("effect-count").textContent).toMatch(/^\d+ interactions$/);
  });
});

describe("US-MOT-17 the effect menu's Component effects group", () => {
  it("links ripple and lists the ones to come as text marked Soon", () => {
    render(
      <GroupedNav
        label="Interactions"
        groups={componentEffectNavGroup(cards)}
        base="/interactions"
        current="ripple"
        links={[{ label: "All interactions", href: "/interactions" }]}
      />,
    );
    const nav = screen.getByRole("navigation", { name: "Interactions" });
    const ripple = within(nav).getByRole("link", { name: "Ripple" });
    expect(ripple.getAttribute("href")).toBe("/interactions/ripple");
    expect(ripple.getAttribute("aria-current")).toBe("page");
    expect(within(nav).queryByRole("link", { name: /Glow/ })).toBeNull();
    const soon = [...nav.querySelectorAll("[data-soon]")].map((item) => item.textContent);
    expect(soon).toEqual(["GlowSoon"]);
  });
});

describe("US-MOT-17 ripple's playground", () => {
  const Playground = componentEffectPlaygrounds.ripple;
  if (!Playground) throw new Error("ripple has no playground");
  const press = (button: HTMLElement) => fireEvent.keyDown(button, { key: "Enter", bubbles: true });
  const settings = {
    path: "/interactions/ripple",
    reducedMotion: "It holds still.",
    siteUrl: "https://kolamui.com",
    themes: [],
  };
  const openTab = (name: string) => fireEvent.click(screen.getByRole("tab", { name }));
  const inks = () => document.querySelectorAll('[data-slot="ripple-ink"]').length;

  it("has real buttons, its switch on Props, the stage's settings on Style, and the code", () => {
    render(<Playground {...settings} code="<ThemeProvider effects={[ripple]}>" />);
    for (const name of ["Save changes", "Cancel", "More options", "Publish", "Delete"]) {
      expect(screen.getByRole("button", { name }).getAttribute("data-slot")).toBe("button");
    }
    expect(screen.getByRole("button", { name: "Delete" })).toHaveProperty("disabled", true);
    expect(screen.getByRole("button", { name: /Saving/ }).getAttribute("aria-busy")).toBe("true");
    expect(screen.getByRole("switch", { name: "Ripple on" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    openTab("Style");
    expect(screen.getByRole("radiogroup", { name: "Mode" })).toBeDefined();
    expect(screen.getByRole("switch", { name: "Reduced motion" })).toBeDefined();
    openTab("Code");
    expect(screen.getByTestId("code-panel").textContent).toContain("effects={[ripple]}");
  });

  it("ripples a pressed button, and never the disabled or the busy one", () => {
    render(<Playground {...settings} code="" />);
    press(screen.getByRole("button", { name: /Saving/ }));
    expect(inks()).toBe(0);
    press(screen.getByRole("button", { name: "Save changes" }));
    expect(inks()).toBe(1);
    expect(screen.getByRole("button", { name: "Save changes" }).hasAttribute("data-ripple")).toBe(
      true,
    );
  });

  it("takes the effect and its ink away when Ripple on is switched off", () => {
    render(<Playground {...settings} code="" />);
    const save = screen.getByRole("button", { name: "Save changes" });
    press(save);
    expect(inks()).toBe(1);
    fireEvent.click(screen.getByRole("switch", { name: "Ripple on" }));
    expect(inks()).toBe(0);
    expect(save.hasAttribute("data-ripple")).toBe(false);
    press(save);
    expect(inks()).toBe(0);
    fireEvent.click(screen.getByRole("switch", { name: "Ripple on" }));
    press(save);
    expect(inks()).toBe(1);
  });

  it("shows no ink with Reduced motion on", () => {
    render(<Playground {...settings} code="" />);
    openTab("Style");
    fireEvent.click(screen.getByRole("switch", { name: "Reduced motion" }));
    press(screen.getByRole("button", { name: "Save changes" }));
    expect(inks()).toBe(0);
  });

  it("stops the effect when the page is left", () => {
    const { unmount } = render(<Playground {...settings} code="" />);
    const save = screen.getByRole("button", { name: "Save changes" });
    document.body.append(save.cloneNode(true));
    unmount();
    const left = document.body.querySelector<HTMLElement>('[data-slot="button"]');
    if (!left) throw new Error("no button left");
    press(left);
    expect(inks()).toBe(0);
    left.remove();
  });
});
