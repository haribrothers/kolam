// @vitest-environment jsdom
import path from "node:path";
import { readEffectDocs } from "@internal/registry-build/effect-items";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { componentEffectCards, componentEffectNavGroup } from "../../lib/component-effects";
import { GroupedNav } from "../components-docs/grouped-nav";
import { componentEffectPlaygrounds, frostedNotice } from "./component-effect-playgrounds";
import { EffectsGallery } from "./effects-gallery";

// From the site's root, where the tests run.
const effectsDir = path.resolve("../../packages/ui/effects");
const cards = componentEffectCards(await readEffectDocs(effectsDir));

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
  // The edge blur card's scroll area watches its size.
  globalThis.ResizeObserver ??= class {
    observe() {}
    disconnect() {}
    unobserve() {}
  } as unknown as typeof ResizeObserver;
});
afterEach(() => cleanup());

describe("US-MOT-18 the gallery's Component effects section", () => {
  it("links ripple, glass refraction and specular to their pages, with nothing marked Soon", () => {
    render(<EffectsGallery page="interactions" effects={[]} componentEffects={cards} />);
    const section = screen.getByTestId("component-effects");
    expect(screen.getByTestId("component-effect-count").textContent).toBe("8 effects");
    const shown = within(section).getAllByTestId("component-effect-card");
    expect(shown.map((card) => within(card).getByRole("link").getAttribute("href"))).toEqual([
      "/interactions/ripple",
      "/interactions/glass-refraction",
      "/interactions/specular",
      "/interactions/magnetic",
      "/interactions/shine",
      "/interactions/focus-glow",
      "/interactions/click-burst",
      "/interactions/edge-blur",
    ]);
    expect(section.querySelector('[data-slot="soon"], [data-soon]')).toBeNull();
    const glass = shown.slice(1, 3).map((card) => ({
      reduced: card.querySelector('[data-slot="effect-reduced-motion"]')?.textContent,
      browsers: card.querySelector('[data-slot="effect-browsers"]')?.textContent,
    }));
    expect(glass).toEqual([
      {
        reduced: "Reduced motion: unchanged; refraction doesn't move.",
        browsers: "Chromium; other browsers keep frosted glass.",
      },
      {
        reduced: "Reduced motion: the light rests at the top-left edge.",
        browsers: "Every modern browser.",
      },
    ]);
  });

  it("shows each glass card's picture in the Glass look, with a real glass layer in it", () => {
    render(<EffectsGallery page="interactions" effects={[]} componentEffects={cards} />);
    const card = (name: string) =>
      screen
        .getAllByTestId("component-effect-card")
        .find((each) => each.getAttribute("data-effect") === name);
    const liquid = card("glass-refraction")?.querySelector('[data-slot="effect-preview"]');
    expect(liquid?.querySelector('[data-look="glass"] [data-float]')).not.toBeNull();
    const specular = card("specular")?.querySelector('[data-slot="effect-preview"]');
    expect(specular?.querySelector('[data-look="glass"] [data-slot="card"]')).not.toBeNull();
  });
});

describe("US-MOT-18 the effect menu's Component effects group", () => {
  it("links all three, none marked Soon", () => {
    render(
      <GroupedNav
        label="Interactions"
        groups={componentEffectNavGroup(cards)}
        base="/interactions"
        current="glass-refraction"
        links={[{ label: "All interactions", href: "/interactions" }]}
      />,
    );
    const nav = screen.getByRole("navigation", { name: "Interactions" });
    const links = ["Ripple", "Glass refraction", "Specular"].map((name) =>
      within(nav).getByRole("link", { name }),
    );
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/interactions/ripple",
      "/interactions/glass-refraction",
      "/interactions/specular",
    ]);
    expect(links[1]?.getAttribute("aria-current")).toBe("page");
    expect(nav.querySelector("[data-soon]")).toBeNull();
  });
});

describe("US-MOT-18 the glass effects' playground", () => {
  const playground = (name: string) => {
    const Playground = componentEffectPlaygrounds[name];
    if (!Playground) throw new Error(`${name} has no playground`);
    return Playground;
  };
  const settings = {
    path: "/interactions/glass-refraction",
    reducedMotion: "It holds still.",
    siteUrl: "https://kolamui.com",
    themes: [],
  };
  const openTab = (name: string) => fireEvent.click(screen.getByRole("tab", { name }));
  const switchOn = (name: string) =>
    screen.getByRole("switch", { name }).getAttribute("aria-checked") === "true";

  it.each([
    ["glass-refraction", { liquid: true, highlight: false }],
    ["specular", { liquid: false, highlight: true }],
  ])("%s starts with its own effect on, and reduced motion off", (name, on) => {
    const Playground = playground(name);
    render(<Playground {...settings} code="" />);
    expect(switchOn("Glass refraction on")).toBe(on.liquid);
    expect(switchOn("Moving highlight")).toBe(on.highlight);
    expect(screen.getByText("Move the pointer over the glass.")).toBeDefined();
    openTab("Style");
    expect(switchOn("Reduced motion")).toBe(false);
  });

  it("shows one scene for both: a chrome header, the dialog in place and a floating toolbar", () => {
    const Playground = playground("glass-refraction");
    render(<Playground {...settings} code="<ThemeProvider effects={[glassRefraction]}>" />);
    const scene = screen.getByTestId("glass-scene");
    expect(scene.closest("[data-look]")?.getAttribute("data-look")).toBe("glass");
    expect(scene.getAttribute("data-backdrop")).toBe("dark");
    expect(scene.querySelector("[data-chrome]")?.textContent).toBe("AcmeOverviewInvoicesCustomers");
    const dialog = within(scene).getByRole("region", { name: "Delete invoice?" });
    expect(dialog.getAttribute("data-slot")).toBe("dialog-content");
    expect(dialog.textContent).toContain("INV-1042 will be deleted for everyone.");
    // Shown in place, not opened: nothing on the page is a modal.
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(within(dialog).getByRole("button", { name: "Delete" })).toBeDefined();
    const toolbar = within(scene).getByRole("toolbar", { name: "Playback" });
    expect(toolbar.hasAttribute("data-float")).toBe(true);
    for (const name of ["Previous", "Pause", "Next"]) {
      expect(within(toolbar).getByRole("button", { name })).toBeDefined();
    }
    expect(scene.textContent).toContain("Night bus · dark backdrop");
    openTab("Code");
    expect(screen.getByTestId("code-panel").textContent).toContain("effects={[glassRefraction]}");
  });

  it("says why the glass stays frosted outside Chromium, on the glass refraction page only", () => {
    // jsdom names no Chromium brand, like Safari and Firefox.
    const Liquid = playground("glass-refraction");
    const view = render(<Liquid {...settings} code="" />);
    expect(screen.getByTestId("frosted-notice").textContent).toBe(
      "Liquid refraction needs a Chromium browser. This shows frosted glass.",
    );
    expect(frostedNotice).toBe(
      "Liquid refraction needs a Chromium browser. This shows frosted glass.",
    );
    view.unmount();
    const Specular = playground("specular");
    render(<Specular {...settings} code="" />);
    expect(screen.queryByTestId("frosted-notice")).toBeNull();
  });

  it("holds the scene in reduced motion with the switch", () => {
    const Playground = playground("specular");
    render(<Playground {...settings} code="" />);
    const scene = screen.getByTestId("glass-scene");
    expect(scene.closest('[data-reduced-motion="always"]')).toBeNull();
    openTab("Style");
    fireEvent.click(screen.getByRole("switch", { name: "Reduced motion" }));
    expect(
      screen.getByTestId("glass-scene").closest('[data-reduced-motion="always"]'),
    ).not.toBeNull();
  });

  it("runs the moving highlight while it is switched on, and takes it away when it is off", () => {
    // jsdom applies no look CSS, so the scene's glass token is set here as the look would set it.
    const Playground = playground("specular");
    render(<Playground {...settings} code="" />);
    const scene = screen.getByTestId("glass-scene");
    scene.style.setProperty("--glass-refraction", "48");
    fireEvent.click(screen.getByRole("switch", { name: "Moving highlight" }));
    fireEvent.click(screen.getByRole("switch", { name: "Moving highlight" }));
    expect(scene.querySelector("[data-chrome]")?.hasAttribute("data-specular")).toBe(true);
    expect(scene.querySelector('[data-slot="dialog-content"]')?.hasAttribute("data-specular")).toBe(
      true,
    );
    fireEvent.click(screen.getByRole("switch", { name: "Moving highlight" }));
    expect(scene.querySelector("[data-specular]")).toBeNull();
  });
});
