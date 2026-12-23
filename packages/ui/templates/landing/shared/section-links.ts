"use client";

import { useReducedMotion } from "@kolamui/motion";
import type { MouseEvent } from "react";

/**
 * Scrolls to the section a link such as `#pricing` names and puts the focus on its heading, or on
 * the section itself where that takes the focus, as the page's content does for Skip to content.
 */
export function goToSection(hash: string, reducedMotion: boolean): boolean {
  const section = hash.length > 1 ? document.getElementById(hash.slice(1)) : null;
  if (!section) return false;
  const heading = section.hasAttribute("tabindex")
    ? section
    : (section.querySelector<HTMLElement>("h1, h2, h3") ?? section);
  // A heading takes focus from a script only, so it stays out of the Tab order.
  if (!heading.hasAttribute("tabindex")) heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  section.scrollIntoView({ behavior: reducedMotion ? "instant" : "smooth", block: "start" });
  // The address names the section, so it can be shared and Back returns.
  if (window.location.hash !== hash) window.history.pushState(window.history.state, "", hash);
  return true;
}

/**
 * A click handler for whatever holds the page's links: one to a section scrolls there smoothly, or
 * jumps with reduced motion, and moves the focus along. Every other link works as it always does.
 */
export function useSectionLinks() {
  const reducedMotion = useReducedMotion();
  return (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const href = (event.target as Element).closest("a[href]")?.getAttribute("href");
    if (href?.startsWith("#") && goToSection(href, reducedMotion)) event.preventDefault();
  };
}
