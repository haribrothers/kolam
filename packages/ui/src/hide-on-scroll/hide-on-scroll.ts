"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { hideOnScrollPresets } from "./presets";
import type { HideOnScroll, HideOnScrollOptions } from "./styles";

/** The nearest element round this one that scrolls up and down, or nothing for the page itself. */
const scrollerOf = (element: HTMLElement): HTMLElement | null => {
  for (let node = element.parentElement; node && node !== document.body; node = node.parentElement)
    if (/auto|scroll/.test(getComputedStyle(node).overflowY)) return node;
  return null;
};

const speeds = {
  fast: "var(--duration-base)",
  normal: "var(--duration-slow)",
  slow: "var(--duration-slower)",
};
const properties = ["translate", "opacity", "transform"] as const;

/**
 * Hides a header as the reader scrolls down past `offset`, and brings it back on any scroll up.
 * Put `ref` on the header, which is sticky or fixed. It stays while focus or an open menu is
 * inside it, and with reduced motion it never hides.
 */
export function useHideOnScroll<T extends HTMLElement = HTMLElement>(
  options: HideOnScrollOptions = {},
): HideOnScroll<T> {
  const {
    offset = 64,
    exit = "slide",
    edge = "top",
    speed = "normal",
    container,
  } = withPreset<HideOnScrollOptions>(options, hideOnScrollPresets);
  const [header, setHeader] = useState<T | null>(null);
  const own = useRef<T | null>(null);
  const [away, setAway] = useState(false);
  const still = useStill(own);
  const ref = useCallback((node: T | null) => {
    own.current = node;
    setHeader(node);
  }, []);
  const hidden = away && !still;

  useEffect(() => {
    header?.toggleAttribute("data-still", still);
    if (!header || still) {
      setAway(false);
      return;
    }
    const scroller = container?.current ?? scrollerOf(header);
    /** Where the page is, less the stretch past its ends that some browsers bounce through. */
    const place = () => {
      const box = scroller ?? document.documentElement;
      const at = scroller ? scroller.scrollTop : window.scrollY;
      return Math.max(0, Math.min(at, box.scrollHeight - box.clientHeight));
    };
    const busy = () =>
      header.contains(document.activeElement) ||
      header.querySelector('[aria-expanded="true"]') !== null;
    let last = place();
    const onScroll = () => {
      const now = place();
      if (now < last || now <= offset) setAway(false);
      else if (now > last && !busy()) setAway(true);
      last = now;
    };
    const onFocus = () => setAway(false);
    const target = scroller ?? window;
    target.addEventListener("scroll", onScroll, { passive: true });
    header.addEventListener("focusin", onFocus);
    return () => {
      target.removeEventListener("scroll", onScroll);
      header.removeEventListener("focusin", onFocus);
    };
  }, [header, still, offset, container]);

  // The header is given back as it was. Kept apart from the drawing below, so a header that turns
  // round halfway carries on from where it is.
  useEffect(() => {
    if (!header || still) return;
    return () => {
      for (const name of [...properties, "transition", "transformOrigin", "pointerEvents"] as const)
        header.style[name] = "";
      header.removeAttribute("data-away");
    };
  }, [header, still]);

  // Only its transform and opacity change, so the page under it is never laid out again.
  useEffect(() => {
    if (!header) return;
    const { style } = header;
    const up = edge === "top" ? -1 : 1;
    if (still) return;
    header.toggleAttribute("data-away", hidden);
    const time = `${speeds[speed]} ${hidden ? "var(--ease-in-out)" : "var(--ease-enter)"}`;
    style.transition = properties.map((name) => `${name} ${time}`).join(", ");
    style.transformOrigin = edge === "top" ? "50% 0" : "50% 100%";
    if (hidden) {
      // Far enough to clear the gap a floating header leaves at its edge, and its shadow.
      const css = getComputedStyle(header);
      const gap = Number.parseFloat(edge === "top" ? css.top : css.bottom) || 0;
      const far = header.offsetHeight + Math.max(0, gap) + 12;
      style.translate = `0 ${up * (exit === "slide" ? far : exit === "fade" ? far * 0.3 : 0)}px`;
      style.opacity = exit === "slide" ? "" : "0";
      style.transform = exit === "fold" ? `perspective(600px) rotateX(${up * 88}deg)` : "";
      style.pointerEvents = "none";
    } else {
      style.translate = "0 0px";
      style.opacity = exit === "slide" ? "" : "1";
      style.transform = exit === "fold" ? "perspective(600px) rotateX(0deg)" : "";
      style.pointerEvents = "";
    }
  }, [header, hidden, still, exit, edge, speed]);

  return { ref, hidden };
}
