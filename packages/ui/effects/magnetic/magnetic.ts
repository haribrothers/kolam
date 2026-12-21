import { defineEffect } from "@kolamui/motion";

/** The controls that drift: buttons and toggles, found by their slot. */
const target = '[data-slot="button"], [data-slot="toggle"]';

/** True where motion is reduced: inside `MotionConfig reducedMotion="always"`, or by the system setting. */
function reducesMotion(element: Element): boolean {
  if (element.closest('[data-reduced-motion="always"]')) return true;
  if (element.closest('[data-reduced-motion="never"]')) return false;
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** A control that can't be used right now: disabled or busy. It holds still. */
function resting(element: Element): boolean {
  return (
    element.matches(":disabled") ||
    element.getAttribute("aria-disabled") === "true" ||
    element.getAttribute("aria-busy") === "true"
  );
}

/** A length custom property on the element in px, or the fallback where it isn't set. */
function lengthOf(element: Element, name: string, fallback: number): number {
  const value = Number.parseFloat(getComputedStyle(element).getPropertyValue(name));
  return Number.isFinite(value) ? value : fallback;
}

/** The spring token's stiffness and damping (`--spring-snappy: 500 32`), or its standard values. */
function springOf(element: Element): [number, number] {
  const [stiffness, damping] = getComputedStyle(element)
    .getPropertyValue("--spring-snappy")
    .trim()
    .split(/\s+/)
    .map(Number);
  return Number.isFinite(stiffness) && Number.isFinite(damping)
    ? [stiffness as number, damping as number]
    : [500, 32];
}

/** One control on its spring: where it is, how fast it moves and where it is pulled to. */
interface Drift {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  spring: [number, number];
}

/**
 * Where the pointer pulls a control to, in px from its place. `box` is the control's own place,
 * without its drift, so the drift never feeds back into the pull. Toward: up to `pull` px toward
 * the pointer, strongest over the control and gone `reach` px from it. Away: a lean from the
 * pointer that is strongest half way in and gone again at the control's edge, so the control is
 * always back in place by the time the pointer reaches it and can be clicked.
 */
export function magneticPull(
  box: { left: number; top: number; width: number; height: number },
  pointer: { x: number; y: number },
  { reach, pull, away }: { reach: number; pull: number; away: boolean },
): { x: number; y: number } {
  const cx = box.left + box.width / 2;
  const cy = box.top + box.height / 2;
  const dx = pointer.x - cx;
  const dy = pointer.y - cy;
  // How far the pointer is outside the box: 0 over it.
  const gapX = Math.max(0, Math.abs(dx) - box.width / 2);
  const gapY = Math.max(0, Math.abs(dy) - box.height / 2);
  const gap = Math.hypot(gapX, gapY);
  if (gap >= reach || reach <= 0) return { x: 0, y: 0 };
  const near = 1 - gap / reach;
  if (away) {
    if (gap === 0) return { x: 0, y: 0 };
    const length = Math.hypot(dx, dy) || 1;
    // Rises from the edge of reach to half way, then falls back to nothing at the control.
    const lean = pull * Math.sin(Math.PI * near);
    return { x: (-dx / length) * lean, y: (-dy / length) * lean };
  }
  // Over the control it follows the pointer smoothly from the centre; outside, it leans to it.
  const fx = Math.max(-1, Math.min(1, dx / (box.width / 2 || 1)));
  const fy = Math.max(-1, Math.min(1, dy / (box.height / 2 || 1)));
  return { x: fx * pull * near, y: fy * pull * near };
}

/**
 * Magnetic: buttons and toggles drift toward the pointer when it comes within `--magnetic-reach`
 * (24 px), up to `--magnetic-pull` (6 px), and spring back on `--spring-snappy` when it leaves.
 * `--magnetic-direction: away` makes them lean away instead, never so far that they can't be
 * clicked. Keyboard use is unchanged, disabled and busy controls hold still, and it does nothing
 * on a touch screen or with reduced motion.
 *
 * Pass it to ThemeProvider: `<ThemeProvider effects={[magnetic]}>`. Set the options as CSS
 * custom properties on the page or on one control. magnetic.css moves the controls.
 */
export const magnetic = defineEffect({
  id: "magnetic",
  name: "Magnetic",
  description: "Buttons drift toward the pointer and spring back.",
  reducedMotion: "none",
  install() {
    if (typeof document === "undefined") return () => {};
    const coarse = typeof matchMedia === "function" ? matchMedia("(pointer: coarse)") : undefined;
    const drifts = new Map<HTMLElement, Drift>();
    let pointer: { x: number; y: number } | undefined;
    let frame = 0;
    let last = 0;

    const settle = (element: HTMLElement) => {
      drifts.delete(element);
      element.removeAttribute("data-magnetic");
      element.style.removeProperty("--magnetic-x");
      element.style.removeProperty("--magnetic-y");
    };

    /** Sets each control's pull from the pointer, then steps every spring by one frame. */
    const step = (now: number) => {
      frame = 0;
      const seconds = Math.min(1 / 30, last ? (now - last) / 1000 : 1 / 60);
      last = now;
      if (pointer) {
        for (const element of document.querySelectorAll<HTMLElement>(target)) {
          const drift = drifts.get(element);
          if (resting(element) || reducesMotion(element)) {
            if (drift) {
              drift.tx = 0;
              drift.ty = 0;
            }
            continue;
          }
          const box = element.getBoundingClientRect();
          const own = {
            left: box.left - (drift?.x ?? 0),
            top: box.top - (drift?.y ?? 0),
            width: box.width,
            height: box.height,
          };
          const style = getComputedStyle(element);
          const reach = lengthOf(element, "--magnetic-reach", 24);
          const pull = lengthOf(element, "--magnetic-pull", 6);
          const away = style.getPropertyValue("--magnetic-direction").trim() === "away";
          const to = magneticPull(own, pointer, { reach, pull, away });
          if (!drift && to.x === 0 && to.y === 0) continue;
          const moving = drift ?? {
            x: 0,
            y: 0,
            vx: 0,
            vy: 0,
            tx: 0,
            ty: 0,
            spring: springOf(element),
          };
          moving.tx = to.x;
          moving.ty = to.y;
          if (!drift) {
            drifts.set(element, moving);
            element.setAttribute("data-magnetic", "");
          }
        }
      }
      for (const [element, drift] of drifts) {
        if (!element.isConnected) {
          drifts.delete(element);
          continue;
        }
        const [stiffness, damping] = drift.spring;
        // A real spring, stepped in small slices so a stiff one stays steady.
        for (let slice = 0; slice < 4; slice += 1) {
          const dt = seconds / 4;
          drift.vx += (stiffness * (drift.tx - drift.x) - damping * drift.vx) * dt;
          drift.vy += (stiffness * (drift.ty - drift.y) - damping * drift.vy) * dt;
          drift.x += drift.vx * dt;
          drift.y += drift.vy * dt;
        }
        const still =
          Math.abs(drift.tx - drift.x) < 0.05 &&
          Math.abs(drift.ty - drift.y) < 0.05 &&
          Math.abs(drift.vx) < 0.5 &&
          Math.abs(drift.vy) < 0.5;
        if (still && drift.tx === 0 && drift.ty === 0) {
          settle(element);
          continue;
        }
        element.style.setProperty("--magnetic-x", `${drift.x.toFixed(2)}px`);
        element.style.setProperty("--magnetic-y", `${drift.y.toFixed(2)}px`);
      }
      // Runs only while something is still moving or the pointer is near a control.
      if (drifts.size > 0) frame = requestAnimationFrame(step);
      else last = 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch" || coarse?.matches) return;
      pointer = { x: event.clientX, y: event.clientY };
      wake();
    };
    const onLeave = () => {
      pointer = undefined;
      for (const drift of drifts.values()) {
        drift.tx = 0;
        drift.ty = 0;
      }
      wake();
    };
    const onOut = (event: PointerEvent) => {
      if (!event.relatedTarget) onLeave();
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerout", onOut);
    window.addEventListener("blur", onLeave);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerout", onOut);
      window.removeEventListener("blur", onLeave);
      for (const element of [...drifts.keys()]) settle(element);
    };
  },
});
