import { defineEffect } from "@kolamui/motion";

/** The controls that burst: everything with the button's slot. */
const target = '[data-slot="button"]';
/** How long the lines fly for, in ms, where click-burst.css can't be read. */
const flightMs = 200;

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

/** How many lines burst from a press: `--click-burst-lines` on the button, 4 to 16, 8 by default. */
export function burstLines(button: Element): number {
  const lines = Math.round(
    Number.parseFloat(getComputedStyle(button).getPropertyValue("--click-burst-lines")),
  );
  return Number.isFinite(lines) ? Math.min(16, Math.max(4, lines)) : 8;
}

/** The burst's own animation time in ms, as click-burst.css sets it. */
function flightTime(line: Element): number {
  const seconds = Number.parseFloat(getComputedStyle(line).animationDuration);
  return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : flightMs;
}

/**
 * Click burst: when a Button is pressed, 8 short lines in `accent` burst from the press point and
 * fade, over --duration-base. A key press (Enter or Space) bursts from the button's centre.
 * Disabled and busy buttons never burst, and with reduced motion nothing does.
 *
 * Pass it to ThemeProvider: `<ThemeProvider effects={[clickBurst]}>`. The lines are drawn by
 * click-burst.css, over the page, so a button's corners never clip them.
 */
export const clickBurst = defineEffect({
  id: "click-burst",
  name: "Click burst",
  description: "Short lines burst from where a button is pressed.",
  reducedMotion: "none",
  install() {
    if (typeof document === "undefined") return () => {};
    const bursts = new Map<HTMLElement, ReturnType<typeof setTimeout>>();

    const remove = (burst: HTMLElement) => {
      clearTimeout(bursts.get(burst));
      bursts.delete(burst);
      burst.remove();
    };

    /** A burst of lines at a point of the page, in the button's settings. */
    const burstAt = (button: HTMLElement, x: number, y: number) => {
      if (reducesMotion(button)) return;
      const count = burstLines(button);
      const burst = document.createElement("span");
      burst.setAttribute("data-slot", "click-burst");
      burst.setAttribute("aria-hidden", "true");
      burst.style.left = `${x}px`;
      burst.style.top = `${y}px`;
      // The button's colour settings travel with the burst, which sits outside it.
      const style = getComputedStyle(button);
      for (const name of ["--click-burst-color", "--click-burst-reach"]) {
        const value = style.getPropertyValue(name).trim();
        if (value) burst.style.setProperty(name, value);
      }
      // A small turn of the whole star from press to press, so no two bursts look stamped.
      const turn = (bursts.size * 17) % 45;
      for (let index = 0; index < count; index += 1) {
        const line = document.createElement("span");
        line.style.setProperty("--click-burst-angle", `${turn + (360 / count) * index}deg`);
        burst.append(line);
      }
      document.body.append(burst);
      const first = burst.firstElementChild;
      first?.addEventListener("animationend", () => remove(burst));
      bursts.set(
        burst,
        setTimeout(() => remove(burst), (first ? flightTime(first) : flightMs) + 50),
      );
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || !event.isPrimary) return;
      const button = pressed(event);
      if (button) burstAt(button, event.clientX, event.clientY);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || (event.key !== "Enter" && event.key !== " ")) return;
      const button = pressed(event);
      if (!button) return;
      const box = button.getBoundingClientRect();
      burstAt(button, box.left + box.width / 2, box.top + box.height / 2);
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
      for (const burst of [...bursts.keys()]) remove(burst);
    };
  },
});
