// Effects are add-ons: each one finds components by their data-slot hooks and adds behaviour from
// outside, so installing an effect changes no component file. Every effect says what it does when
// reduced motion is on.

import type { EffectId } from "./looks";

export interface Effect {
  id: EffectId;
  name: string;
  description: string;
  reducedMotion: string;
  /** Starts the effect and returns the function that stops it. */
  install: () => () => void;
}

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The floating glass parts: app chrome, overlays and floating controls. */
const glassTargets = [
  "[data-chrome]",
  "[data-float]",
  '[data-slot="dialog-content"]',
  '[data-slot="select-popup"]',
  '[data-slot="tabs-list"]',
].join(", ");

/** Glass falls back to solid in high contrast and when transparency is reduced. */
function glassAllowed(): boolean {
  const html = document.documentElement;
  return (
    html.dataset.look === "glass" &&
    html.dataset.theme !== "high-contrast" &&
    html.dataset.transparency !== "reduce" &&
    !matchMedia("(prefers-reduced-transparency: reduce), (prefers-contrast: more)").matches
  );
}

/** Calls `apply` for every target now and whenever targets appear or the page settings change. */
function watchTargets(selector: string, apply: () => void): () => void {
  let frame = 0;
  const sizes = new ResizeObserver(() => schedule());
  const run = () => {
    for (const element of document.querySelectorAll(selector)) sizes.observe(element);
    apply();
  };
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(run);
  };
  // Popups mount into <body> when they open; the look and mode live on <html>.
  const tree = new MutationObserver(schedule);
  tree.observe(document.body, { childList: true, subtree: true });
  const settings = new MutationObserver(schedule);
  settings.observe(document.documentElement, { attributes: true });
  run();
  return () => {
    cancelAnimationFrame(frame);
    tree.disconnect();
    settings.disconnect();
    sizes.disconnect();
  };
}

// Ripple ---------------------------------------------------------------------------------------

const ripple: Effect = {
  id: "ripple",
  name: "Ripple",
  description: "Buttons show ink spreading from where they were pressed.",
  reducedMotion: "No ripple; the press overlay of the look still shows.",
  install() {
    const onDown = (event: PointerEvent) => {
      const button = (event.target as Element | null)?.closest<HTMLElement>('[data-slot="button"]');
      if (!button || button.matches(':disabled, [aria-disabled="true"], [aria-busy="true"]'))
        return;
      if (reducedMotion()) return;
      const box = button.getBoundingClientRect();
      const size = Math.hypot(box.width, box.height) * 2;
      const ink = document.createElement("span");
      ink.dataset.effect = "ripple";
      ink.setAttribute("aria-hidden", "true");
      ink.style.width = ink.style.height = `${size}px`;
      ink.style.left = `${event.clientX - box.left - size / 2}px`;
      ink.style.top = `${event.clientY - box.top - size / 2}px`;
      button.append(ink);
      ink.addEventListener("animationend", () => ink.remove(), { once: true });
    };
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      for (const ink of document.querySelectorAll('[data-effect="ripple"]')) ink.remove();
    };
  },
};

// Liquid refraction -----------------------------------------------------------------------------

/**
 * Only Chromium draws an SVG filter inside backdrop-filter. Other engines drop the whole
 * declaration, which would lose the blur too, so they keep the frosted glass instead.
 */
export const liquidSupported = () =>
  Boolean(
    (
      navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }
    ).userAgentData?.brands.some((entry) => entry.brand === "Chromium"),
  );

const SVG_NS = "http://www.w3.org/2000/svg";
const maps = new Map<string, string>();

/**
 * A displacement map for a rounded box: inside a bezel along the edge, each pixel points back
 * towards the middle, more strongly near the edge, so the backdrop bends like the rim of a lens.
 * Red holds the sideways shift and green the vertical one; 128 means no shift.
 */
function displacementMap(width: number, height: number, radius: number, bezel: number): string {
  const key = `${width}x${height}r${radius}b${bezel}`;
  const cached = maps.get(key);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return "";
  const image = context.createImageData(width, height);
  const halfW = width / 2;
  const halfH = height / 2;
  const r = Math.min(radius, halfW, halfH);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x + 0.5 - halfW;
      const dy = y + 0.5 - halfH;
      const px = Math.abs(dx);
      const py = Math.abs(dy);
      const qx = px - (halfW - r);
      const qy = py - (halfH - r);
      let distance: number;
      let nx = 0;
      let ny = 0;
      if (qx > 0 && qy > 0) {
        const length = Math.hypot(qx, qy) || 1;
        distance = r - length;
        nx = qx / length;
        ny = qy / length;
      } else if (halfW - px < halfH - py) {
        distance = halfW - px;
        nx = 1;
      } else {
        distance = halfH - py;
        ny = 1;
      }
      const strength = distance < bezel ? (1 - Math.max(distance, 0) / bezel) ** 2 : 0;
      // Sample from nearer the middle: the shift points against the outward normal.
      const shiftX = -Math.sign(dx) * nx * strength;
      const shiftY = -Math.sign(dy) * ny * strength;
      const index = (y * width + x) * 4;
      image.data[index] = 128 + shiftX * 127;
      image.data[index + 1] = 128 + shiftY * 127;
      image.data[index + 2] = 128;
      image.data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  const url = canvas.toDataURL();
  maps.set(key, url);
  return url;
}

const liquid: Effect = {
  id: "liquid",
  name: "Liquid refraction",
  description:
    "Glass chrome, overlays and floating controls bend what is behind their edges (Chromium; other browsers keep frosted glass).",
  reducedMotion: "Unchanged: refraction does not move.",
  install() {
    if (!liquidSupported()) return () => {};
    const defs = document.createElementNS(SVG_NS, "svg");
    defs.setAttribute("aria-hidden", "true");
    defs.setAttribute("width", "0");
    defs.setAttribute("height", "0");
    defs.style.position = "absolute";
    document.body.append(defs);
    let count = 0;

    const apply = () => {
      for (const element of document.querySelectorAll<HTMLElement>(glassTargets)) {
        if (!glassAllowed() || document.documentElement.dataset.glass !== "liquid") {
          element.style.removeProperty("backdrop-filter");
          continue;
        }
        const width = Math.round(element.offsetWidth);
        const height = Math.round(element.offsetHeight);
        if (width < 8 || height < 8) continue;
        const radius = Number.parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0;
        const bezel = Math.round(Math.min(28, Math.min(width, height) / 3));
        const key = `${width}x${height}r${radius}`;
        let id = element.dataset.liquidFilter;
        if (!id || element.dataset.liquidKey !== key) {
          id = `k-liquid-${++count}`;
          const filter = document.createElementNS(SVG_NS, "filter");
          filter.id = id;
          for (const [name, value] of Object.entries({
            x: "0",
            y: "0",
            width: String(width),
            height: String(height),
            filterUnits: "userSpaceOnUse",
            primitiveUnits: "userSpaceOnUse",
            "color-interpolation-filters": "sRGB",
          })) {
            filter.setAttribute(name, value);
          }
          const map = document.createElementNS(SVG_NS, "feImage");
          map.setAttribute("href", displacementMap(width, height, radius, bezel));
          map.setAttribute("x", "0");
          map.setAttribute("y", "0");
          map.setAttribute("width", String(width));
          map.setAttribute("height", String(height));
          map.setAttribute("preserveAspectRatio", "none");
          map.setAttribute("result", "map");
          const shift = document.createElementNS(SVG_NS, "feDisplacementMap");
          shift.setAttribute("in", "SourceGraphic");
          shift.setAttribute("in2", "map");
          shift.setAttribute(
            "scale",
            getComputedStyle(element).getPropertyValue("--glass-refraction").trim() || "48",
          );
          shift.setAttribute("xChannelSelector", "R");
          shift.setAttribute("yChannelSelector", "G");
          filter.append(map, shift);
          document.getElementById(element.dataset.liquidFilter ?? "")?.remove();
          defs.append(filter);
          element.dataset.liquidFilter = id;
          element.dataset.liquidKey = key;
        }
        element.style.setProperty(
          "backdrop-filter",
          `url(#${id}) blur(var(--glass-liquid-blur, 3px)) saturate(180%)`,
        );
      }
    };

    const stop = watchTargets(glassTargets, apply);
    return () => {
      stop();
      for (const element of document.querySelectorAll<HTMLElement>("[data-liquid-filter]")) {
        element.style.removeProperty("backdrop-filter");
        delete element.dataset.liquidFilter;
        delete element.dataset.liquidKey;
      }
      defs.remove();
    };
  },
};

// Moving highlight ------------------------------------------------------------------------------

const specular: Effect = {
  id: "specular",
  name: "Moving highlight",
  description: "A soft light on glass surfaces follows the pointer.",
  reducedMotion: "The light stays still at the top-left edge.",
  install() {
    const targets = `${glassTargets}, [data-slot="card"]`;
    const mark = () => {
      for (const element of document.querySelectorAll<HTMLElement>(targets)) {
        element.dataset.specular = "";
      }
    };
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      if (reducedMotion()) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        for (const element of document.querySelectorAll<HTMLElement>("[data-specular]")) {
          const box = element.getBoundingClientRect();
          element.style.setProperty("--specular-x", `${event.clientX - box.left}px`);
          element.style.setProperty("--specular-y", `${event.clientY - box.top}px`);
        }
      });
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    const stop = watchTargets(targets, mark);
    return () => {
      stop();
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", onMove);
      for (const element of document.querySelectorAll<HTMLElement>("[data-specular]")) {
        delete element.dataset.specular;
        element.style.removeProperty("--specular-x");
        element.style.removeProperty("--specular-y");
      }
    };
  },
};

export const effects: Effect[] = [ripple, liquid, specular];
