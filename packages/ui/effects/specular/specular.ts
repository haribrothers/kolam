import { defineEffect } from "@kolamui/motion";

/**
 * What the light shows on: the glass layers (dialogs, Select popups, `data-chrome` app chrome and
 * `data-float` controls) and cards, which the Glass look turns to glass too.
 */
const surfaces = [
  '[data-slot="dialog-content"]',
  '[data-slot="select-popup"]',
  '[data-slot="card"]',
  "[data-chrome]",
  "[data-float]",
].join(", ");

/** How far from a surface, in px, the pointer still moves its light: the light's own radius. */
const reach = 180;

/** The settings that turn glass on or solid, and reduced motion inside `MotionConfig`. */
const settings = [
  "data-look",
  "data-theme",
  "data-mode",
  "data-transparency",
  "data-reduced-motion",
  "data-chrome",
  "data-float",
  "data-slot",
];

/** The system settings that change what the light does: solid glass, and reduced motion. */
const queries = [
  "(prefers-contrast: more)",
  "(prefers-reduced-transparency: reduce)",
  "(prefers-reduced-motion: reduce)",
];

/** True where motion is reduced: inside `MotionConfig reducedMotion="always"`, or by the system setting. */
function reducesMotion(element: Element): boolean {
  if (element.closest('[data-reduced-motion="always"]')) return true;
  if (element.closest('[data-reduced-motion="never"]')) return false;
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * True where glass is on: the Glass look sets `--glass-refraction`, every other look leaves it out,
 * and high contrast and reduced transparency empty it.
 */
function onGlass(element: Element): boolean {
  return getComputedStyle(element).getPropertyValue("--glass-refraction").trim() !== "";
}

/**
 * Specular: a soft white light (`--specular-intensity`, 20% in the Glass look) on glass layers and cards follows the pointer. With reduced
 * motion it stays still at the top-left edge. It draws in the Glass look only, and never in high
 * contrast or with reduced transparency.
 *
 * Pass it to ThemeProvider: `<ThemeProvider effects={[specular]}>`. The light is drawn by
 * specular.css.
 */
export const specular = defineEffect({
  id: "specular",
  name: "Specular",
  description: "A soft light follows the pointer on glass.",
  reducedMotion: "still",
  install() {
    if (typeof document === "undefined") return () => {};
    /** The surfaces that show the light now. */
    const lit = new Set<HTMLElement>();

    const unlight = (element: HTMLElement) => {
      lit.delete(element);
      element.removeAttribute("data-specular");
      element.style.removeProperty("--specular-x");
      element.style.removeProperty("--specular-y");
    };

    /** Lights every surface on glass, puts reduced-motion ones back at the edge, and unlights the rest. */
    const mark = () => {
      const seen = new Set<HTMLElement>();
      for (const element of document.querySelectorAll<HTMLElement>(surfaces)) {
        if (!onGlass(element)) continue;
        seen.add(element);
        lit.add(element);
        element.setAttribute("data-specular", "");
        if (reducesMotion(element)) {
          element.style.removeProperty("--specular-x");
          element.style.removeProperty("--specular-y");
        }
      }
      for (const element of [...lit]) if (!seen.has(element)) unlight(element);
    };

    let pointer: { x: number; y: number } | undefined;
    let frame = 0;
    const follow = () => {
      frame = 0;
      if (!pointer) return;
      for (const element of lit) {
        if (reducesMotion(element)) continue;
        const box = element.getBoundingClientRect();
        const x = pointer.x - box.left;
        const y = pointer.y - box.top;
        // Only a surface the light reaches is updated, so a move repaints only what it lights.
        if (x < -reach || y < -reach || x > box.width + reach || y > box.height + reach) continue;
        element.style.setProperty("--specular-x", `${Math.round(x)}px`);
        element.style.setProperty("--specular-y", `${Math.round(y)}px`);
      }
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointer = { x: event.clientX, y: event.clientY };
      if (!frame) frame = requestAnimationFrame(follow);
    };

    let pending: ReturnType<typeof setTimeout> | undefined;
    const soon = () => {
      if (pending === undefined) {
        pending = setTimeout(() => {
          pending = undefined;
          mark();
        }, 0);
      }
    };
    const tree = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === "attributes") return soon();
        for (const node of [...record.addedNodes, ...record.removedNodes]) {
          if (node instanceof Element && (node.matches(surfaces) || node.querySelector(surfaces))) {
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
    const media = queries.map((query) =>
      typeof matchMedia === "function" ? matchMedia(query) : undefined,
    );
    for (const list of media) list?.addEventListener("change", soon);
    document.addEventListener("pointermove", onMove, { passive: true });

    mark();
    return () => {
      clearTimeout(pending);
      if (frame) cancelAnimationFrame(frame);
      tree.disconnect();
      for (const list of media) list?.removeEventListener("change", soon);
      document.removeEventListener("pointermove", onMove);
      for (const element of [...lit]) unlight(element);
    };
  },
});
