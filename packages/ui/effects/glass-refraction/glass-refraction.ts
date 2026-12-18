import { defineEffect } from "@kolamui/motion";

/**
 * The glass layers that refract: dialogs, Select popups, app chrome (`data-chrome` headers and
 * sidebars) and floating controls (`data-float` toolbars and buttons).
 */
const layers = [
  '[data-slot="dialog-content"]',
  '[data-slot="select-popup"]',
  "[data-chrome]",
  "[data-float]",
].join(", ");

/** How long a layer's size has to stay put, in ms, before its map is drawn again. */
const settleMs = 150;
/** Layers smaller than this, in px, are too small to bend. */
const smallest = 8;
/** How deep the bent rim reaches in from the edge at most, in px. */
const deepestRim = 28;
/** How many maps are kept for sizes no layer has any more. */
const keptMaps = 24;

const svgNs = "http://www.w3.org/2000/svg";

/** The settings that turn glass on or solid: the look, the theme, the mode and transparency. */
const settings = [
  "data-look",
  "data-theme",
  "data-mode",
  "data-transparency",
  "data-chrome",
  "data-float",
  "data-slot",
];

/** The system settings that turn glass solid: the look's CSS empties its tokens under them. */
const solidQueries = ["(prefers-contrast: more)", "(prefers-reduced-transparency: reduce)"];

let engine: boolean | undefined;

/**
 * True in Chromium browsers (Chrome, Edge, Arc, Opera), the only engines that draw an SVG filter
 * inside `backdrop-filter`. Safari and Firefox would drop the whole declaration, and the blur
 * with it, so there the effect attaches nothing. The engine is detected once.
 */
export function refractsHere(): boolean {
  if (engine === undefined) {
    const data =
      typeof navigator === "undefined"
        ? undefined
        : (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } })
            .userAgentData;
    engine = Boolean(data?.brands?.some((entry) => entry.brand === "Chromium"));
  }
  return engine;
}

/**
 * How far glass bends here: the Glass look's `--glass-refraction` (48) as the layer reads it, or 0
 * where glass is off. Every other look leaves it out, and high contrast and reduced transparency
 * empty it, so reading the token tells whether glass is on without asking which look is active.
 */
function refraction(element: Element): number {
  const value = Number.parseFloat(
    getComputedStyle(element).getPropertyValue("--glass-refraction").trim(),
  );
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/** Displacement maps by box: `<width>x<height>r<radius>`, as data URLs. */
const maps = new Map<string, string>();

/**
 * A displacement map for a rounded box: near the edge, each pixel points back towards the middle,
 * more strongly the closer it is to the edge, so the backdrop bends like the rim of a lens. Red
 * holds the sideways shift and green the vertical one; 128 means no shift. Boxes of the same size
 * share one map.
 */
function displacementMap(width: number, height: number, radius: number): string {
  const key = `${width}x${height}r${radius}`;
  const cached = maps.get(key);
  if (cached !== undefined) {
    // The most recently used stay longest.
    maps.delete(key);
    maps.set(key, cached);
    return cached;
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return "";
  const image = context.createImageData(width, height);
  const halfW = width / 2;
  const halfH = height / 2;
  const rim = Math.max(1, Math.round(Math.min(deepestRim, Math.min(width, height) / 3)));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x + 0.5 - halfW;
      const dy = y + 0.5 - halfH;
      const px = Math.abs(dx);
      const py = Math.abs(dy);
      const qx = px - (halfW - radius);
      const qy = py - (halfH - radius);
      let distance: number;
      let nx = 0;
      let ny = 0;
      if (qx > 0 && qy > 0) {
        // In a rounded corner: the edge is the corner's arc.
        const length = Math.hypot(qx, qy) || 1;
        distance = radius - length;
        nx = qx / length;
        ny = qy / length;
      } else if (halfW - px < halfH - py) {
        distance = halfW - px;
        nx = 1;
      } else {
        distance = halfH - py;
        ny = 1;
      }
      const strength = distance < rim ? (1 - Math.max(distance, 0) / rim) ** 2 : 0;
      // Sample from nearer the middle: the shift points against the outward edge.
      const index = (y * width + x) * 4;
      image.data[index] = 128 - Math.sign(dx) * nx * strength * 127;
      image.data[index + 1] = 128 - Math.sign(dy) * ny * strength * 127;
      image.data[index + 2] = 128;
      image.data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  const url = canvas.toDataURL();
  maps.set(key, url);
  while (maps.size > keptMaps) maps.delete(maps.keys().next().value as string);
  return url;
}

/** A layer the effect has bent, with the inline backdrop-filter it had before. */
interface Bent {
  filter: string;
  before: string;
}

let installs = 0;

/**
 * Glass refraction: the backdrop near the edge of each glass layer bends towards the middle, like the
 * rim of a lens. It draws in the Glass look only, in Chromium only; elsewhere, and in high
 * contrast or with reduced transparency, glass stays frosted. Refraction doesn't move, so reduced
 * motion leaves it on.
 *
 * Pass it to ThemeProvider: `<ThemeProvider effects={[glassRefraction]}>`. `--glass-refraction` (48)
 * sets how far the rim bends and `--glass-liquid-blur` (3 px) the blur that goes with it.
 */
export const glassRefraction = defineEffect({
  id: "glass-refraction",
  name: "Glass refraction",
  description: "Glass edges bend what is behind them, like the rim of a lens.",
  reducedMotion: "still",
  engines: ["chromium"],
  install() {
    // Safari and Firefox keep frosted glass: nothing is attached, nothing is logged.
    if (!refractsHere() || typeof document === "undefined") return () => {};
    const prefix = `kolam-liquid-${++installs}`;
    const defs = document.createElementNS(svgNs, "svg");
    defs.setAttribute("data-slot", "glass-refraction-filters");
    defs.setAttribute("aria-hidden", "true");
    defs.setAttribute("focusable", "false");
    defs.setAttribute("width", "0");
    defs.setAttribute("height", "0");
    defs.style.position = "absolute";
    defs.style.pointerEvents = "none";
    document.body.append(defs);

    /** Filters by box and strength, each shared by every layer of that size. */
    const filters = new Map<string, SVGFilterElement>();
    const bent = new Map<HTMLElement, Bent>();

    /**
     * The filter for a box. Chromium runs a filter inside `backdrop-filter` in device pixels, so
     * its region and its shift are scaled by the device pixel ratio; the map is drawn once in CSS
     * pixels and stretched to fit.
     */
    const filterFor = (width: number, height: number, radius: number, scale: number) => {
      const ratio = window.devicePixelRatio || 1;
      const key = `${width}x${height}r${radius}s${scale}d${ratio}`;
      const known = filters.get(key);
      if (known) return known;
      const url = displacementMap(width, height, radius);
      if (!url) return null;
      const filter = document.createElementNS(svgNs, "filter");
      filter.id = `${prefix}-${key}`.replace(/\./g, "_");
      for (const [name, value] of Object.entries({
        x: "0",
        y: "0",
        width: String(width * ratio),
        height: String(height * ratio),
        filterUnits: "userSpaceOnUse",
        primitiveUnits: "userSpaceOnUse",
        "color-interpolation-filters": "sRGB",
      })) {
        filter.setAttribute(name, value);
      }
      const map = document.createElementNS(svgNs, "feImage");
      map.setAttribute("href", url);
      for (const [name, value] of Object.entries({
        x: "0",
        y: "0",
        width: String(width * ratio),
        height: String(height * ratio),
        preserveAspectRatio: "none",
        result: "map",
      })) {
        map.setAttribute(name, value);
      }
      const shift = document.createElementNS(svgNs, "feDisplacementMap");
      for (const [name, value] of Object.entries({
        in: "SourceGraphic",
        in2: "map",
        scale: String(scale * ratio),
        xChannelSelector: "R",
        yChannelSelector: "G",
      })) {
        shift.setAttribute(name, value);
      }
      filter.append(map, shift);
      defs.append(filter);
      filters.set(key, filter);
      return filter;
    };

    const release = (element: HTMLElement) => {
      const was = bent.get(element);
      if (!was) return;
      bent.delete(element);
      if (was.before) element.style.setProperty("backdrop-filter", was.before);
      else element.style.removeProperty("backdrop-filter");
    };

    let frame: ReturnType<typeof setTimeout> | undefined;
    let settling: ReturnType<typeof setTimeout> | undefined;
    /** Applies on the next frame: a popup that opens bends as it appears. */
    const soon = () => {
      if (frame === undefined) {
        frame = setTimeout(() => {
          frame = undefined;
          apply();
        }, 0);
      }
    };
    /** Applies once a layer's size has settled, so a resize draws one new map, not one a frame. */
    const settled = () => {
      clearTimeout(settling);
      settling = setTimeout(() => {
        settling = undefined;
        apply();
      }, settleMs);
    };

    const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(settled) : undefined;
    /** Bends every glass layer that may, and lets go of every one that no longer may. */
    const apply = () => {
      const seen = new Set<HTMLElement>();
      for (const element of document.querySelectorAll<HTMLElement>(layers)) {
        seen.add(element);
        sizes?.observe(element);
        const scale = refraction(element);
        const width = Math.round(element.offsetWidth);
        const height = Math.round(element.offsetHeight);
        // Layers larger than the window would need a map as big as the screen: they stay frosted.
        const fits =
          width >= smallest &&
          height >= smallest &&
          width <= window.innerWidth &&
          height <= window.innerHeight;
        if (!scale || !fits) {
          release(element);
          continue;
        }
        const corner = Number.parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0;
        const radius = Math.round(Math.min(corner, width / 2, height / 2));
        const filter = filterFor(width, height, radius, scale);
        if (!filter) continue;
        const was = bent.get(element);
        if (was?.filter === filter.id) continue;
        const before = was ? was.before : element.style.getPropertyValue("backdrop-filter");
        bent.set(element, { filter: filter.id, before });
        element.style.setProperty(
          "backdrop-filter",
          `url(#${filter.id}) blur(var(--glass-liquid-blur, 3px)) saturate(180%)`,
        );
      }
      for (const element of [...bent.keys()]) {
        if (!seen.has(element)) {
          sizes?.unobserve(element);
          release(element);
        }
      }
      // A filter no layer uses any more goes; its map stays cached for the next layer that size.
      const used = new Set([...bent.values()].map((entry) => entry.filter));
      for (const [key, filter] of filters) {
        if (!used.has(filter.id)) {
          filter.remove();
          filters.delete(key);
        }
      }
    };

    const tree = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === "attributes") return soon();
        for (const node of [...record.addedNodes, ...record.removedNodes]) {
          if (node instanceof Element && (node.matches(layers) || node.querySelector(layers))) {
            return soon();
          }
        }
      }
    });
    tree.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: settings,
    });
    const media = solidQueries.map((query) =>
      typeof matchMedia === "function" ? matchMedia(query) : undefined,
    );
    for (const list of media) list?.addEventListener("change", soon);
    window.addEventListener("resize", settled);

    apply();
    return () => {
      clearTimeout(frame);
      clearTimeout(settling);
      tree.disconnect();
      sizes?.disconnect();
      for (const list of media) list?.removeEventListener("change", soon);
      window.removeEventListener("resize", settled);
      for (const element of [...bent.keys()]) release(element);
      defs.remove();
    };
  },
});
