import { defineEffect } from "@kolamui/motion";

/** What it fades: Kolam's ScrollArea, or anything else marked as a scroll area. */
const target = '[data-slot="scroll-area"]';
/** The edges of a scroller, in the order they are stored. */
const sides = ["top", "bottom", "left", "right"] as const;
type Side = (typeof sides)[number];

/** True where motion is reduced: inside `MotionConfig reducedMotion="always"`, or by the system setting. */
function reducesMotion(element: Element): boolean {
  if (element.closest('[data-reduced-motion="always"]')) return true;
  if (element.closest('[data-reduced-motion="never"]')) return false;
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * The edges of a scroller with more content past them, given which edges may fade: `start` is
 * the top and the reading start (the left, or the right in a right-to-left page), `end` the
 * bottom and the reading end. Less than a pixel to go counts as the end.
 */
export function edgesWithMore(
  scroll: {
    scrollTop: number;
    scrollLeft: number;
    scrollHeight: number;
    scrollWidth: number;
    clientHeight: number;
    clientWidth: number;
  },
  { edges, rtl }: { edges: "both" | "start" | "end"; rtl: boolean },
): Record<Side, boolean> {
  const down = scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop;
  // In a right-to-left page scrollLeft runs from 0 at the right edge to a negative number.
  const across = Math.abs(scroll.scrollLeft);
  const wide = scroll.scrollWidth - scroll.clientWidth;
  const more = {
    top: scroll.scrollTop > 1,
    bottom: down > 1,
    left: rtl ? wide - across > 1 : across > 1,
    right: rtl ? across > 1 : wide - across > 1,
  };
  const start = edges !== "end";
  const end = edges !== "start";
  return {
    top: start && more.top,
    bottom: end && more.bottom,
    left: (rtl ? end : start) && more.left,
    right: (rtl ? start : end) && more.right,
  };
}

/** One scroll area the effect has taken: its scroller and the blur layers on its edges. */
interface Taken {
  scroller: HTMLElement;
  layers: HTMLElement[];
  sizes: ResizeObserver | null;
  onScroll: () => void;
}

/**
 * Edge blur: an edge of a ScrollArea, or of any `[data-slot="scroll-area"]`, with more content
 * past it fades and blurs progressively over `--edge-blur-size` (32 px), and the blur goes as the
 * reader reaches that end. `--edge-blur-edges: start` or `end` keeps it to one end. Where
 * `backdrop-filter` is missing it is a plain fade, and with reduced motion a still fade.
 *
 * Pass it to ThemeProvider: `<ThemeProvider effects={[edgeBlur]}>`. edge-blur.css draws it.
 */
export const edgeBlur = defineEffect({
  id: "edge-blur",
  name: "Edge blur",
  description: "Scroll edges fade and blur while there is more to see.",
  reducedMotion: "still",
  install() {
    if (typeof document === "undefined") return () => {};
    const taken = new Map<HTMLElement, Taken>();

    /** Marks each edge of the area with more past it, so edge-blur.css fades and blurs it. */
    const measure = (root: HTMLElement) => {
      const area = taken.get(root);
      if (!area) return;
      const style = getComputedStyle(root);
      const option = style.getPropertyValue("--edge-blur-edges").trim();
      const edges = option === "start" || option === "end" ? option : "both";
      const more = edgesWithMore(area.scroller, { edges, rtl: style.direction === "rtl" });
      for (const side of sides) root.toggleAttribute(`data-edge-blur-${side}`, more[side]);
      root.toggleAttribute("data-edge-blur-still", reducesMotion(root));
      // The layers cover the scroller, which may sit inside the area with its scrollbars beside it.
      if (area.scroller !== root) {
        const outer = root.getBoundingClientRect();
        const inner = area.scroller.getBoundingClientRect();
        root.style.setProperty("--edge-blur-inset-top", `${inner.top - outer.top}px`);
        root.style.setProperty("--edge-blur-inset-left", `${inner.left - outer.left}px`);
        root.style.setProperty("--edge-blur-inset-width", `${area.scroller.clientWidth}px`);
        root.style.setProperty("--edge-blur-inset-height", `${area.scroller.clientHeight}px`);
      }
    };

    const take = (root: HTMLElement) => {
      if (taken.has(root)) return;
      const scroller =
        root.querySelector<HTMLElement>(':scope > [data-slot="scroll-area-viewport"]') ??
        root.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]') ??
        root;
      // Blur layers sit over the scroller. A scroller that is the area itself would scroll them
      // away, so it only fades.
      const layers =
        scroller === root
          ? []
          : sides.map((side) => {
              const layer = document.createElement("div");
              layer.setAttribute("data-slot", "edge-blur");
              layer.setAttribute("data-side", side);
              layer.setAttribute("aria-hidden", "true");
              root.append(layer);
              return layer;
            });
      let frame = 0;
      const onScroll = () => {
        if (!frame)
          frame = requestAnimationFrame(() => {
            frame = 0;
            measure(root);
          });
      };
      const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(onScroll) : null;
      sizes?.observe(scroller);
      for (const child of scroller.children) sizes?.observe(child);
      scroller.addEventListener("scroll", onScroll, { passive: true });
      root.setAttribute("data-edge-blur", "");
      scroller.setAttribute("data-edge-blur-scroller", "");
      taken.set(root, { scroller, layers, sizes, onScroll });
      measure(root);
    };

    const release = (root: HTMLElement) => {
      const area = taken.get(root);
      if (!area) return;
      taken.delete(root);
      area.sizes?.disconnect();
      area.scroller.removeEventListener("scroll", area.onScroll);
      area.scroller.removeAttribute("data-edge-blur-scroller");
      for (const layer of area.layers) layer.remove();
      root.removeAttribute("data-edge-blur");
      root.removeAttribute("data-edge-blur-still");
      for (const side of sides) root.removeAttribute(`data-edge-blur-${side}`);
      for (const name of ["top", "left", "width", "height"]) {
        root.style.removeProperty(`--edge-blur-inset-${name}`);
      }
    };

    const sweep = () => {
      const present = new Set(document.querySelectorAll<HTMLElement>(target));
      for (const root of present) take(root);
      for (const root of [...taken.keys()]) {
        if (!present.has(root)) release(root);
        else measure(root);
      }
    };
    let pending: ReturnType<typeof setTimeout> | undefined;
    const soon = () => {
      if (pending === undefined)
        pending = setTimeout(() => {
          pending = undefined;
          sweep();
        }, 0);
    };
    const tree = new MutationObserver((records) => {
      for (const record of records) {
        // A change inside a scroll area may change how much there is to scroll.
        if (record.target instanceof Element && record.target.closest(target)) return soon();
        // Reduced motion or the direction changed around a scroll area.
        if (
          record.type === "attributes" &&
          record.target instanceof Element &&
          record.target.querySelector(target)
        ) {
          return soon();
        }
        for (const node of [...record.addedNodes, ...record.removedNodes]) {
          if (node instanceof Element && (node.matches(target) || node.querySelector(target))) {
            return soon();
          }
        }
      }
    });
    tree.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-reduced-motion", "dir"],
    });
    const motion =
      typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : undefined;
    motion?.addEventListener("change", soon);
    window.addEventListener("resize", soon);
    sweep();
    return () => {
      clearTimeout(pending);
      tree.disconnect();
      motion?.removeEventListener("change", soon);
      window.removeEventListener("resize", soon);
      for (const root of [...taken.keys()]) release(root);
    };
  },
});
