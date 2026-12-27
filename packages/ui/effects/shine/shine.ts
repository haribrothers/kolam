import { defineEffect } from "@kolamui/motion";

/**
 * What shines: primary buttons (the Button's default variant, filled with `primary`) and any
 * button or toggle marked `data-shine`.
 */
const target = '[data-slot="button"], [data-slot="toggle"]';
/** How long the sheen takes, in ms, where shine.css can't be read. */
const passMs = 480;

/** True where motion is reduced: inside `MotionConfig reducedMotion="always"`, or by the system setting. */
function reducesMotion(element: Element): boolean {
  if (element.closest('[data-reduced-motion="always"]')) return true;
  if (element.closest('[data-reduced-motion="never"]')) return false;
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** The primary button or marked control an event landed on, unless it is disabled or busy. */
function shining(event: Event): HTMLElement | null {
  if (!(event.target instanceof Element)) return null;
  const control = event.target.closest<HTMLElement>(target);
  if (!control) return null;
  const primary = control.classList.contains("bg-primary") || control.hasAttribute("data-shine");
  if (!primary || control.getAttribute("data-shine") === "off") return null;
  if (control.matches(":disabled") || control.getAttribute("aria-disabled") === "true") return null;
  if (control.getAttribute("aria-busy") === "true") return null;
  return control;
}

/** The sheen's own animation time in ms, as shine.css sets it. */
function passTime(sheen: HTMLElement): number {
  const seconds = Number.parseFloat(getComputedStyle(sheen).animationDuration);
  return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : passMs;
}

/**
 * Shine: when a primary Button is hovered or gets keyboard focus, a sheen passes across it once,
 * over --duration-slower. It passes again only after the pointer or focus has left and come back.
 * Disabled and busy buttons never shine, and with reduced motion nothing passes.
 *
 * Pass it to ThemeProvider: `<ThemeProvider effects={[shine]}>`. The sheen is drawn by shine.css;
 * `--shine-color` (white) sets its colour.
 */
export const shine = defineEffect({
  id: "shine",
  name: "Shine",
  description: "A sheen passes across a primary button on hover or focus.",
  reducedMotion: "none",
  install() {
    if (typeof document === "undefined") return () => {};
    const sheens = new Map<HTMLElement, ReturnType<typeof setTimeout>>();

    const remove = (sheen: HTMLElement) => {
      clearTimeout(sheens.get(sheen));
      sheens.delete(sheen);
      const control = sheen.parentElement;
      sheen.remove();
      if (control && !control.querySelector(':scope > [data-slot="shine-sheen"]')) {
        control.removeAttribute("data-shining");
      }
    };

    /** One pass across the control, unless one is already on its way. */
    const pass = (control: HTMLElement) => {
      if (reducesMotion(control)) return;
      if (control.querySelector(':scope > [data-slot="shine-sheen"]')) return;
      const sheen = document.createElement("span");
      sheen.setAttribute("data-slot", "shine-sheen");
      sheen.setAttribute("aria-hidden", "true");
      control.setAttribute("data-shining", "");
      control.append(sheen);
      sheen.addEventListener("animationend", () => remove(sheen));
      sheens.set(
        sheen,
        setTimeout(() => remove(sheen), passTime(sheen) + 50),
      );
    };

    const onOver = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const control = shining(event);
      if (!control) return;
      // Moving between the button's own children is not a new hover.
      if (event.relatedTarget instanceof Node && control.contains(event.relatedTarget)) return;
      pass(control);
    };
    const onFocus = (event: FocusEvent) => {
      const control = shining(event);
      if (control?.matches(":focus-visible")) pass(control);
    };

    document.addEventListener("pointerover", onOver, true);
    document.addEventListener("focusin", onFocus, true);
    return () => {
      document.removeEventListener("pointerover", onOver, true);
      document.removeEventListener("focusin", onFocus, true);
      for (const sheen of [...sheens.keys()]) remove(sheen);
    };
  },
});
