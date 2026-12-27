// What every style shares: the pointer, followed with a little weight, how open the light round it
// is, and a clock that runs only while something moves.
import { frameClock, watchTheme } from "../../system/pointer-canvas";
import type { LogoLightLook } from "./styles";

export interface Light {
  look: LogoLightLook;
  /** The logo in CSS pixels. */
  width: number;
  height: number;
  /** Where the light is, from the logo's top left corner, and how open, 0 to 1. */
  x: number;
  y: number;
  open: number;
  /** The pointer itself, and whether it is near enough to answer. */
  pointer: { x: number; y: number; inside: boolean; down: boolean };
  /** Seconds of the entrance so far, at the speed asked for. -1 when it is over or left out. */
  intro: number;
}

export interface LightStyle {
  /** The logo is measured, or a setting or the theme changed. */
  prepare?(light: Light): void;
  /** Moves on and draws. True while there is more to come. */
  frame(light: Light, seconds: number): boolean;
  /** Runs when it stops for good. */
  release?(): void;
}

export interface Running {
  update(look: LogoLightLook): void;
  /** Reads the logo's size and colours again. */
  refresh(): void;
  /** Runs while the logo is seen, and holds still while it isn't. */
  run(on: boolean): void;
  /** Plays the entrance from its start. */
  play(): void;
  stop(): void;
}

/** Runs a style on a logo. The pointer is felt a little way outside it, as its light reaches out. */
export const runLight = (root: HTMLElement, style: LightStyle, first: LogoLightLook): Running => {
  const light: Light = {
    look: first,
    width: 1,
    height: 1,
    x: 0,
    y: 0,
    open: 0,
    pointer: { x: 0, y: 0, inside: false, down: false },
    intro: -1,
  };
  const { pointer } = light;
  let running = false;
  /** Only jelly is pulled. */
  const pulls = () => light.look.style === "jelly";

  const clock = frameClock((seconds) => {
    if (light.intro >= 0) light.intro += seconds * light.look.speed;
    // Where the light was closed it opens in place, rather than fly in from where it left.
    const follow = light.open < 0.01 ? 1 : 1 - Math.exp(-seconds * 14);
    if (pointer.inside) {
      light.x += (pointer.x - light.x) * follow;
      light.y += (pointer.y - light.y) * follow;
    }
    const aim = pointer.inside ? 1 : 0;
    light.open += (aim - light.open) * (1 - Math.exp(-seconds * 7));
    if (Math.abs(aim - light.open) < 0.004) light.open = aim;
    const settling =
      light.open !== aim ||
      (pointer.inside && Math.hypot(pointer.x - light.x, pointer.y - light.y) > 0.3);
    return (style.frame(light, seconds) || settling) && running;
  });
  const wake = () => {
    if (running) clock.wake();
  };

  const refresh = () => {
    light.width = Math.max(1, root.offsetWidth);
    light.height = Math.max(1, root.offsetHeight);
    style.prepare?.(light);
    wake();
  };

  const move = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    const box = root.getBoundingClientRect();
    Object.assign(pointer, {
      x: event.clientX - box.left,
      y: event.clientY - box.top,
      inside: true,
    });
    wake();
  };
  const leave = () => {
    if (pointer.down) return;
    pointer.inside = false;
    wake();
  };
  const press = (event: PointerEvent) => {
    if (event.pointerType === "touch" || event.button !== 0 || !running) return;
    move(event);
    pointer.down = pulls();
    // A pull may go outside the logo, and still ends when it is let go there.
    if (pulls()) root.setPointerCapture?.(event.pointerId);
  };
  const letGo = (event: PointerEvent) => {
    pointer.down = false;
    const box = root.getBoundingClientRect();
    pointer.inside =
      event.type === "pointerup" &&
      event.clientX >= box.left &&
      event.clientX <= box.right &&
      event.clientY >= box.top &&
      event.clientY <= box.bottom;
    wake();
  };
  // In a link, a pull would otherwise pick the link up.
  const drag = (event: Event) => {
    if (pulls()) event.preventDefault();
  };
  const listeners = [
    ["pointermove", move],
    ["pointerleave", leave],
    ["pointerdown", press],
    ["pointerup", letGo],
    ["pointercancel", letGo],
    ["dragstart", drag],
  ] as const;
  for (const [name, listener] of listeners) root.addEventListener(name, listener as EventListener);
  const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(refresh) : undefined;
  sizes?.observe(root);
  const unwatch = watchTheme(refresh);
  refresh();

  return {
    update(look) {
      light.look = look;
      style.prepare?.(light);
      wake();
    },
    refresh,
    run(on) {
      running = on;
      if (on) clock.wake();
      else clock.stop();
    },
    play() {
      light.intro = 0;
      // Its first moment is drawn at once, so the finished logo doesn't show for a frame.
      style.frame(light, 0);
      wake();
    },
    stop() {
      running = false;
      clock.stop();
      sizes?.disconnect();
      unwatch();
      for (const [name, listener] of listeners)
        root.removeEventListener(name, listener as EventListener);
      style.release?.();
    },
  };
};
