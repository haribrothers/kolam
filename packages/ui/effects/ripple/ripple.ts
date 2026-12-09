import { defineEffect } from "@kolamui/motion";

/** The components that ripple: everything with the button's slot. */
const target = '[data-slot="button"]';
/** How long the ink spreads for, in ms, where ripple.css can't be read. */
const spreadMs = 520;

/** True where motion is reduced: inside `MotionConfig reducedMotion="always"`, or by the system setting. */
function reducesMotion(element: Element): boolean {
  if (element.closest('[data-reduced-motion="always"]')) return true;
  if (element.closest('[data-reduced-motion="never"]')) return false;
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** The button a press landed on, unless it is disabled or busy. */
function pressed(event: Event): HTMLElement | null {
  if (!(event.target instanceof Element)) return null;
  const button = event.target.closest<HTMLElement>(target);
  if (!button) return null;
  if (button.matches(":disabled") || button.getAttribute("aria-disabled") === "true") return null;
  if (button.getAttribute("aria-busy") === "true") return null;
  return button;
}

/** The ink's own animation time in ms, as ripple.css sets it. */
function spreadTime(ink: HTMLElement): number {
  const seconds = Number.parseFloat(getComputedStyle(ink).animationDuration);
  return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : spreadMs;
}

/**
 * Ripple: ink in the button's text colour spreads from where the button is pressed, then goes.
 * A key press (Enter or Space) spreads from the centre. Disabled and busy buttons show no ink,
 * and with reduced motion none plays, so only the button's own pressed look shows.
 *
 * Pass it to ThemeProvider: `<ThemeProvider effects={[ripple]}>`. The ink is drawn by ripple.css.
 */
export const ripple = defineEffect({
  id: "ripple",
  name: "Ripple",
  description: "Ink spreads from where you press a button.",
  reducedMotion: "none",
  install() {
    /** Each ink on the page, with the timer that removes it. */
    const inks = new Map<HTMLElement, ReturnType<typeof setTimeout>>();

    const remove = (ink: HTMLElement) => {
      clearTimeout(inks.get(ink));
      inks.delete(ink);
      const button = ink.parentElement;
      ink.remove();
      // The button stops clipping once its last ink has gone.
      if (button && !button.querySelector(':scope > [data-slot="ripple-ink"]')) {
        button.removeAttribute("data-ripple");
      }
    };

    /** Spreads ink from a point of the button, in px from its top left corner. */
    const spread = (button: HTMLElement, x: number, y: number, width: number, height: number) => {
      if (reducesMotion(button)) return;
      // Far enough to reach the corner furthest from the press.
      const radius = Math.ceil(Math.hypot(Math.max(x, width - x), Math.max(y, height - y)));
      const ink = document.createElement("span");
      ink.setAttribute("data-slot", "ripple-ink");
      ink.setAttribute("aria-hidden", "true");
      ink.style.left = `${x - button.clientLeft - radius}px`;
      ink.style.top = `${y - button.clientTop - radius}px`;
      ink.style.width = `${radius * 2}px`;
      ink.style.height = `${radius * 2}px`;
      button.setAttribute("data-ripple", "");
      button.append(ink);
      ink.addEventListener("animationend", () => remove(ink));
      inks.set(
        ink,
        setTimeout(() => remove(ink), spreadTime(ink)),
      );
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || !event.isPrimary) return;
      const button = pressed(event);
      if (!button) return;
      const box = button.getBoundingClientRect();
      spread(button, event.clientX - box.left, event.clientY - box.top, box.width, box.height);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || (event.key !== "Enter" && event.key !== " ")) return;
      const button = pressed(event);
      if (!button) return;
      const box = button.getBoundingClientRect();
      spread(button, box.width / 2, box.height / 2, box.width, box.height);
    };

    // Heard on the way down from the document, so a component that stops the event still ripples.
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
      for (const ink of [...inks.keys()]) remove(ink);
    };
  },
});
