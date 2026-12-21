import { defineEffect } from "@kolamui/motion";

/** The custom properties that place the glow over the focused control. */
const place = ["--focus-glow-x", "--focus-glow-y", "--focus-glow-w", "--focus-glow-h"];

/** A length custom property on the element in px, or the fallback where it isn't set. */
function lengthOf(element: Element, name: string, fallback: number): number {
  const value = Number.parseFloat(getComputedStyle(element).getPropertyValue(name));
  return Number.isFinite(value) ? value : fallback;
}

/**
 * How far the focus ring reaches outside a control, in px: the gap (`--ring-offset`) and the ring
 * (`--ring-width`), 4 px in the standard theme and 5 px in high contrast.
 */
function ringReach(element: Element): number {
  return lengthOf(element, "--ring-offset", 2) + lengthOf(element, "--ring-width", 2);
}

/**
 * Focus glow: when a control shows its focus ring, a soft `accent` glow at 30% spreads 6 px
 * (`--focus-glow-size`) beyond the ring, and the ring itself is unchanged. `--focus-glow-style:
 * brackets` draws four corner brackets round the ring instead. It is off in high contrast, where
 * the 3 px ring is enough, and with reduced motion the glow shows still, with no fade.
 *
 * Pass it to ThemeProvider: `<ThemeProvider effects={[focusGlow]}>`. The glow is one element
 * over the page, drawn by focus-glow.css, so no control's file or shadow changes.
 */
export const focusGlow = defineEffect({
  id: "focus-glow",
  name: "Focus glow",
  description: "A soft accent glow spreads round the focus ring.",
  reducedMotion: "still",
  install() {
    if (typeof document === "undefined") return () => {};
    const glow = document.createElement("div");
    glow.setAttribute("data-slot", "focus-glow");
    glow.setAttribute("aria-hidden", "true");
    for (const corner of ["start-top", "end-top", "start-bottom", "end-bottom"]) {
      const bracket = document.createElement("span");
      bracket.setAttribute("data-bracket", corner);
      glow.append(bracket);
    }
    document.body.append(glow);
    let focused: HTMLElement | null = null;
    let frame = 0;
    const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(() => soon()) : null;

    /** Puts the glow over the focused control, its corners following the control's own. */
    const follow = () => {
      frame = 0;
      if (!focused?.isConnected || !focused.matches(":focus-visible")) return hide();
      const box = focused.getBoundingClientRect();
      const reach = ringReach(focused);
      const style = getComputedStyle(focused);
      const radius = Number.parseFloat(style.borderTopLeftRadius) || 0;
      glow.style.setProperty("--focus-glow-x", `${box.left - reach}px`);
      glow.style.setProperty("--focus-glow-y", `${box.top - reach}px`);
      glow.style.setProperty("--focus-glow-w", `${box.width + reach * 2}px`);
      glow.style.setProperty("--focus-glow-h", `${box.height + reach * 2}px`);
      // A pill stays a pill; any other corner grows by the ring's reach.
      glow.style.setProperty(
        "--focus-glow-radius",
        radius >= Math.min(box.width, box.height) / 2 ? "9999px" : `${radius + reach}px`,
      );
      const brackets = style.getPropertyValue("--focus-glow-style").trim() === "brackets";
      glow.toggleAttribute("data-brackets", brackets);
      // High contrast, on the page or round this control: the 3 px ring is enough.
      glow.toggleAttribute(
        "data-contrast",
        Boolean(focused.closest('[data-theme="high-contrast"]')),
      );
      const inside = focused.closest("[data-reduced-motion]");
      if (inside)
        glow.setAttribute("data-reduced-motion", inside.getAttribute("data-reduced-motion") ?? "");
      else glow.removeAttribute("data-reduced-motion");
      glow.setAttribute("data-on", "");
    };
    const soon = () => {
      if (!frame) frame = requestAnimationFrame(follow);
    };
    const hide = () => {
      glow.removeAttribute("data-on");
      if (focused) sizes?.unobserve(focused);
      focused = null;
    };

    const focusOn = (control: HTMLElement | null) => {
      if (!control || control === glow) return;
      if (control.getAttribute("aria-busy") === "true") return;
      // Only keyboard focus shows the ring, so only keyboard focus glows.
      if (!control.matches(":focus-visible")) return;
      if (focused && focused !== control) sizes?.unobserve(focused);
      focused = control;
      sizes?.observe(control);
      // A new control shows its glow straight away, in its own place, before it fades in.
      glow.removeAttribute("data-on");
      follow();
    };
    const onFocus = (event: FocusEvent) =>
      focusOn(event.target instanceof HTMLElement ? event.target : null);
    const onBlur = (event: FocusEvent) => {
      if (event.target === focused) hide();
    };

    document.addEventListener("focusin", onFocus, true);
    document.addEventListener("focusout", onBlur, true);
    // A scroll or resize anywhere can move the control.
    document.addEventListener("scroll", soon, { capture: true, passive: true });
    window.addEventListener("resize", soon);
    // A control that already has keyboard focus glows at once.
    if (document.activeElement instanceof HTMLElement) focusOn(document.activeElement);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      sizes?.disconnect();
      document.removeEventListener("focusin", onFocus, true);
      document.removeEventListener("focusout", onBlur, true);
      document.removeEventListener("scroll", soon, { capture: true });
      window.removeEventListener("resize", soon);
      for (const name of place) glow.style.removeProperty(name);
      glow.remove();
    };
  },
});
