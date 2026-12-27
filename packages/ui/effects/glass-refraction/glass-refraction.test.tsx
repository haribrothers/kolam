import { readFileSync } from "node:fs";
import path from "node:path";
import { tokens } from "@kolamui/tokens";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Toolbar, ToolbarButton } from "../../src/toolbar";

type Module = typeof import("./glass-refraction");

// Read from the package root, where the tests run.
const item = JSON.parse(readFileSync(path.resolve("effects/glass-refraction/item.json"), "utf8"));

/** The Glass look as a project writes it, cut down to the token the effect reads. */
const lookCss = `
  [data-look="glass"] { --glass-refraction: 48; }
  [data-theme="high-contrast"] [data-look="glass"],
  [data-transparency="reduce"] [data-look="glass"] { --glass-refraction: initial; }
`;

let brands: { brand: string }[] | undefined;
let drawn: string[];
let resized: (() => void) | undefined;
let observed: Set<Element>;
let effect: Module;
let stop: () => void = () => {};
let systemSolid = false;

/** Gives an element the box the browser would lay it out at. */
function sized<T extends HTMLElement>(element: T, width: number, height: number, radius = 0): T {
  Object.defineProperty(element, "offsetWidth", { configurable: true, value: width });
  Object.defineProperty(element, "offsetHeight", { configurable: true, value: height });
  element.style.borderTopLeftRadius = `${radius}px`;
  return element;
}

/** The shape of a fresh page in a browser: a fresh module, so the engine and maps start unknown. */
async function load(): Promise<Module> {
  vi.resetModules();
  return import("./glass-refraction");
}

const filters = () => [
  ...document.querySelectorAll<SVGFilterElement>('[data-slot="glass-refraction-filters"] filter'),
];
const filterOf = (element: HTMLElement) =>
  /url\(#([^)]+)\)/.exec(element.style.getPropertyValue("backdrop-filter"))?.[1];

beforeEach(async () => {
  brands = [{ brand: "Chromium" }, { brand: "Google Chrome" }];
  drawn = [];
  observed = new Set();
  systemSolid = false;
  vi.useFakeTimers();
  vi.stubGlobal("navigator", {
    ...navigator,
    get userAgentData() {
      return brands ? { brands } : undefined;
    },
  });
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: systemSolid && query !== "(prefers-reduced-motion: reduce)",
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        resized = callback;
      }
      observe(element: Element) {
        observed.add(element);
      }
      unobserve(element: Element) {
        observed.delete(element);
      }
      disconnect() {
        observed.clear();
      }
    },
  );
  // A canvas that records each map it draws, by size.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () =>
      ({
        createImageData: (width: number, height: number) => ({
          data: new Uint8ClampedArray(width * height * 4),
          width,
          height,
        }),
        putImageData: () => {},
      }) as unknown as CanvasRenderingContext2D,
  );
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockImplementation(function (
    this: HTMLCanvasElement,
  ) {
    drawn.push(`${this.width}x${this.height}`);
    return `data:image/png;map-${this.width}x${this.height}`;
  });
  const style = document.createElement("style");
  style.dataset.test = "look";
  style.textContent = lookCss;
  document.head.append(style);
  effect = await load();
});

afterEach(() => {
  stop();
  stop = () => {};
  document.head.querySelector('[data-test="look"]')?.remove();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("data-transparency");
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Four glass layers, one of each kind, inside a Glass look. */
function glassLayers() {
  render(
    <div data-look="glass" data-testid="look">
      <header data-chrome="" data-testid="chrome">
        Acme
      </header>
      <div data-slot="dialog-content" data-testid="dialog">
        Delete invoice?
      </div>
      <div data-slot="select-popup" data-testid="popup">
        Team
      </div>
      <Toolbar aria-label="Playback" variant="floating">
        <ToolbarButton aria-label="Pause">II</ToolbarButton>
      </Toolbar>
    </div>,
  );
  return {
    chrome: sized(screen.getByTestId("chrome"), 800, 48),
    dialog: sized(screen.getByTestId("dialog"), 400, 180, 24),
    popup: sized(screen.getByTestId("popup"), 200, 96, 12),
    toolbar: sized(screen.getByRole("toolbar"), 160, 44, 22),
  };
}

describe("US-MOT-18 glass refraction", () => {
  it("is an effect named glass-refraction that needs Chromium and stays on with reduced motion", () => {
    expect(effect.glassRefraction).toMatchObject({
      id: "glass-refraction",
      name: "Glass refraction",
      description: "Glass edges bend what is behind them, like the rim of a lens.",
      reducedMotion: "still",
      engines: ["chromium"],
    });
    expect(item).toMatchObject({
      name: "glass-refraction",
      kind: "effect",
      engines: ["chromium"],
      targets: ["dialog-content", "select-popup"],
    });
  });

  it("reads its strength and blur from the Glass look's tokens, which go solid with it", () => {
    const glass = tokens.looks.items.find((look) => look.id === "glass");
    expect(glass?.tokens["--glass-refraction"]).toBe("48");
    expect(glass?.tokens["--glass-liquid-blur"]).toBe("3px");
    expect(glass?.solid).toEqual(
      expect.arrayContaining(["--glass-refraction", "--glass-liquid-blur"]),
    );
  });

  it("bends a dialog, a Select popup, a data-chrome header and a data-float toolbar in Chromium", () => {
    const layers = glassLayers();
    stop = effect.glassRefraction.install();
    for (const layer of Object.values(layers)) {
      const id = filterOf(layer);
      expect(id, layer.dataset.testid ?? layer.getAttribute("role") ?? "").toBeTruthy();
      expect(layer.style.getPropertyValue("backdrop-filter")).toBe(
        `url(#${id}) blur(var(--glass-liquid-blur, 3px)) saturate(180%)`,
      );
    }
    expect(filters()).toHaveLength(4);
  });

  it("draws each filter from a displacement map of the layer's rounded box, at the look's strength", () => {
    const { dialog } = glassLayers();
    stop = effect.glassRefraction.install();
    const filter = document.getElementById(filterOf(dialog) ?? "");
    expect(filter?.getAttribute("width")).toBe("400");
    expect(filter?.getAttribute("height")).toBe("180");
    expect(filter?.getAttribute("filterUnits")).toBe("userSpaceOnUse");
    const map = filter?.querySelector("feImage");
    expect(map?.getAttribute("href")).toBe("data:image/png;map-400x180");
    expect(map?.getAttribute("preserveAspectRatio")).toBe("none");
    const shift = filter?.querySelector("feDisplacementMap");
    expect(shift?.getAttribute("in")).toBe("SourceGraphic");
    expect(shift?.getAttribute("in2")).toBe("map");
    expect(shift?.getAttribute("scale")).toBe("48");
    expect(shift?.getAttribute("xChannelSelector")).toBe("R");
    expect(shift?.getAttribute("yChannelSelector")).toBe("G");
    // The filters are hidden from assistive tech and take no space or clicks.
    const defs = document.querySelector<SVGSVGElement>('[data-slot="glass-refraction-filters"]');
    expect(defs).toHaveAttribute("aria-hidden", "true");
    expect(defs?.style.position).toBe("absolute");
    expect(defs?.style.pointerEvents).toBe("none");
  });

  it("scales the filter's region and shift to device pixels, and keeps the map in CSS pixels", () => {
    vi.stubGlobal("devicePixelRatio", 2);
    const { dialog } = glassLayers();
    stop = effect.glassRefraction.install();
    const filter = document.getElementById(filterOf(dialog) ?? "");
    expect(filter?.getAttribute("width")).toBe("800");
    expect(filter?.getAttribute("height")).toBe("360");
    expect(filter?.querySelector("feImage")?.getAttribute("width")).toBe("800");
    expect(filter?.querySelector("feDisplacementMap")?.getAttribute("scale")).toBe("96");
    expect(drawn).toContain("400x180");
  });

  it("points the rim of the map towards the middle and leaves the middle still", () => {
    let data: Uint8ClampedArray | undefined;
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockImplementation(
      () =>
        ({
          createImageData: (width: number, height: number) => {
            data = new Uint8ClampedArray(width * height * 4);
            return { data, width, height };
          },
          putImageData: () => {},
        }) as unknown as CanvasRenderingContext2D,
    );
    render(<div data-look="glass" data-float="" data-testid="pill" />);
    sized(screen.getByTestId("pill"), 120, 60);
    stop = effect.glassRefraction.install();
    const at = (x: number, y: number) => {
      const index = (y * 120 + x) * 4;
      return [data?.[index], data?.[index + 1]];
    };
    // The left edge samples from the right, the right edge from the left, the top from below.
    expect(at(0, 30)[0]).toBeGreaterThan(200);
    expect(at(119, 30)[0]).toBeLessThan(56);
    expect(at(60, 0)[1]).toBeGreaterThan(200);
    // The middle doesn't move.
    expect(at(60, 30)).toEqual([128, 128]);
  });

  it("gives layers of the same size one map and one filter", () => {
    render(
      <div data-look="glass">
        <div data-float="" data-testid="a" />
        <div data-float="" data-testid="b" />
        <div data-float="" data-testid="c" />
      </div>,
    );
    const a = sized(screen.getByTestId("a"), 160, 44, 22);
    const b = sized(screen.getByTestId("b"), 160, 44, 22);
    sized(screen.getByTestId("c"), 220, 44, 22);
    stop = effect.glassRefraction.install();
    expect(drawn).toEqual(["160x44", "220x44"]);
    expect(filters()).toHaveLength(2);
    expect(filterOf(a)).toBe(filterOf(b));
  });

  it("keeps a map for its size, so a layer that comes back that size draws nothing new", async () => {
    render(<div data-look="glass" data-float="" data-testid="pill" />);
    sized(screen.getByTestId("pill"), 160, 44, 22);
    stop = effect.glassRefraction.install();
    stop();
    stop = effect.glassRefraction.install();
    expect(drawn).toEqual(["160x44"]);
  });

  it("draws a new map once a layer's size settles, not on every frame of a resize", async () => {
    const { dialog } = glassLayers();
    stop = effect.glassRefraction.install();
    expect(observed.has(dialog)).toBe(true);
    const before = filterOf(dialog);
    drawn = [];
    for (const width of [410, 420, 430]) {
      sized(dialog, width, 180, 24);
      resized?.();
      vi.advanceTimersByTime(100);
    }
    expect(drawn).toEqual([]);
    expect(filterOf(dialog)).toBe(before);
    vi.advanceTimersByTime(50);
    expect(drawn).toEqual(["430x180"]);
    expect(filterOf(dialog)).not.toBe(before);
    expect(document.getElementById(filterOf(dialog) ?? "")?.getAttribute("width")).toBe("430");
    // The old size's filter goes once no layer uses it.
    expect(document.getElementById(before ?? "")).toBeNull();
  });

  it("skips layers larger than the window, and tiny ones", () => {
    render(
      <div data-look="glass">
        <div data-chrome="" data-testid="wide" />
        <div data-slot="dialog-content" data-testid="tall" />
        <div data-float="" data-testid="tiny" />
      </div>,
    );
    const wide = sized(screen.getByTestId("wide"), window.innerWidth + 1, 48);
    const tall = sized(screen.getByTestId("tall"), 400, window.innerHeight + 1);
    const tiny = sized(screen.getByTestId("tiny"), 6, 6);
    stop = effect.glassRefraction.install();
    for (const layer of [wide, tall, tiny]) {
      expect(layer.style.getPropertyValue("backdrop-filter")).toBe("");
    }
    expect(drawn).toEqual([]);
  });

  it.each([
    ["Safari", undefined],
    ["Firefox", undefined],
    ["a browser that names no Chromium brand", [{ brand: "Not A Brand" }]],
  ])("attaches nothing and logs nothing in %s", async (_, given) => {
    brands = given;
    effect = await load();
    const logged = [
      vi.spyOn(console, "error"),
      vi.spyOn(console, "warn"),
      vi.spyOn(console, "log"),
    ];
    const layers = glassLayers();
    stop = effect.glassRefraction.install();
    expect(effect.refractsHere()).toBe(false);
    for (const layer of Object.values(layers)) {
      expect(layer.style.getPropertyValue("backdrop-filter")).toBe("");
    }
    expect(document.querySelector('[data-slot="glass-refraction-filters"]')).toBeNull();
    expect(drawn).toEqual([]);
    for (const spy of logged) expect(spy).not.toHaveBeenCalled();
    stop();
  });

  it("detects the engine once", async () => {
    const read = vi.fn(() => [{ brand: "Chromium" }]);
    vi.stubGlobal("navigator", {
      get userAgentData() {
        return { brands: read() };
      },
    });
    effect = await load();
    effect.glassRefraction.install()();
    effect.glassRefraction.install()();
    expect(effect.refractsHere()).toBe(true);
    expect(read).toHaveBeenCalledTimes(1);
  });

  it("draws nothing in a look other than glass", () => {
    render(
      <div data-look="brutal">
        <div data-chrome="" data-testid="chrome" />
        <div data-float="" data-testid="float" />
      </div>,
    );
    sized(screen.getByTestId("chrome"), 800, 48);
    sized(screen.getByTestId("float"), 160, 44);
    stop = effect.glassRefraction.install();
    expect(screen.getByTestId("chrome").style.getPropertyValue("backdrop-filter")).toBe("");
    expect(screen.getByTestId("float").style.getPropertyValue("backdrop-filter")).toBe("");
    expect(drawn).toEqual([]);
  });

  it.each([
    ["high contrast", "data-theme", "high-contrast"],
    ["reduced transparency", "data-transparency", "reduce"],
  ])(
    "lets go of every layer in %s, and bends them again when it is turned off",
    async (_, name, value) => {
      const layers = glassLayers();
      stop = effect.glassRefraction.install();
      expect(filterOf(layers.dialog)).toBeTruthy();
      document.documentElement.setAttribute(name, value);
      await vi.advanceTimersByTimeAsync(0);
      for (const layer of Object.values(layers)) {
        expect(layer.style.getPropertyValue("backdrop-filter")).toBe("");
      }
      expect(filters()).toHaveLength(0);
      document.documentElement.removeAttribute(name);
      await vi.advanceTimersByTimeAsync(0);
      expect(filterOf(layers.dialog)).toBeTruthy();
    },
  );

  it("follows the system's contrast and transparency settings when they change", () => {
    const listeners = new Map<string, () => void>();
    vi.stubGlobal("matchMedia", (query: string) => ({
      get matches() {
        return systemSolid;
      },
      media: query,
      addEventListener: (_: string, listener: () => void) => listeners.set(query, listener),
      removeEventListener: (_: string, listener: () => void) => {
        if (listeners.get(query) === listener) listeners.delete(query);
      },
    }));
    const { toolbar } = glassLayers();
    stop = effect.glassRefraction.install();
    expect([...listeners.keys()]).toEqual([
      "(prefers-contrast: more)",
      "(prefers-reduced-transparency: reduce)",
    ]);
    // The look's CSS empties the token under the setting; the effect hears the change.
    document.head
      .querySelector('[data-test="look"]')
      ?.append("[data-look] { --glass-refraction: initial; }");
    listeners.get("(prefers-contrast: more)")?.();
    vi.advanceTimersByTime(0);
    expect(toolbar.style.getPropertyValue("backdrop-filter")).toBe("");
    stop();
    expect(listeners.size).toBe(0);
  });

  it("bends a layer that opens later, such as a popup", async () => {
    stop = effect.glassRefraction.install();
    const view = render(<div data-look="glass" />);
    const popup = document.createElement("div");
    popup.setAttribute("data-slot", "select-popup");
    sized(popup, 200, 96, 12);
    view.container.querySelector("[data-look]")?.append(popup);
    await vi.advanceTimersByTimeAsync(0);
    expect(filterOf(popup)).toBeTruthy();
    popup.remove();
    await vi.advanceTimersByTimeAsync(0);
    expect(filters()).toHaveLength(0);
  });

  it("clean-up puts back each layer's own backdrop-filter and removes its filters", () => {
    const { chrome, dialog } = glassLayers();
    chrome.style.setProperty("backdrop-filter", "var(--chrome-filter)");
    // Timers the components keep of their own.
    const theirs = vi.getTimerCount();
    stop = effect.glassRefraction.install();
    expect(filterOf(chrome)).toBeTruthy();
    stop();
    stop = () => {};
    expect(chrome.style.getPropertyValue("backdrop-filter")).toBe("var(--chrome-filter)");
    expect(dialog.style.getPropertyValue("backdrop-filter")).toBe("");
    expect(document.querySelector('[data-slot="glass-refraction-filters"]')).toBeNull();
    expect(observed.size).toBe(0);
    expect(vi.getTimerCount()).toBe(theirs);
  });
});
