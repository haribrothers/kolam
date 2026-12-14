type MotionLibrary = typeof import("motion");

let library: Promise<MotionLibrary> | undefined;

/**
 * Loads Motion (motion.dev) the first time a JavaScript preset plays, so pages that use only CSS
 * presets never download it.
 */
export function loadMotion(): Promise<MotionLibrary> {
  library ??= import("motion");
  return library;
}

/** A motion token's value on an element, as the page's CSS sets it. */
function token(element: Element, name: string): string {
  return getComputedStyle(element).getPropertyValue(name).trim();
}

/** A spring token (`--spring-bouncy: 400 18`) as stiffness and damping. */
export function readSpring(
  element: Element,
  name: string,
): { stiffness: number; damping: number } | null {
  const [stiffness, damping] = token(element, name).split(/\s+/).map(Number);
  if (!Number.isFinite(stiffness) || !Number.isFinite(damping)) return null;
  return { stiffness: stiffness as number, damping: damping as number };
}

/** A duration token in seconds. */
export function readSeconds(element: Element, name: string): number | null {
  const value = token(element, name);
  const number = Number.parseFloat(value);
  if (!Number.isFinite(number)) return null;
  return value.endsWith("ms") ? number / 1000 : number;
}

/** A `cubic-bezier()` easing token as its four numbers. */
export function readCubicBezier(
  element: Element,
  name: string,
): [number, number, number, number] | null {
  const match = /^cubic-bezier\(([^)]*)\)$/.exec(token(element, name));
  const numbers = match?.[1]?.split(",").map(Number) ?? [];
  if (numbers.length !== 4 || !numbers.every(Number.isFinite)) return null;
  return numbers as [number, number, number, number];
}

/** Something that can be stopped: a running Motion animation. */
export interface Playback {
  stop(): void;
}

/** Where a spring starts from: `x` and `y` in px, `rotate` in degrees. */
export interface SpringFrom {
  readonly opacity?: number;
  readonly scale?: number;
  readonly x?: number;
  readonly y?: number;
  readonly rotate?: number;
}

/** The transform an element holds at `from`, until Motion has loaded and takes over. */
function startTransform(from: SpringFrom): string {
  const parts: string[] = [];
  if (from.x !== undefined || from.y !== undefined) {
    parts.push(`translate(${from.x ?? 0}px, ${from.y ?? 0}px)`);
  }
  if (from.scale !== undefined) parts.push(`scale(${from.scale})`);
  if (from.rotate !== undefined) parts.push(`rotate(${from.rotate}deg)`);
  return parts.join(" ");
}

/**
 * Springs an element from `from` to its own place, size and angle on a spring token, after the
 * wrapper's `delay`; an `opacity` fades in over `--duration-fast`. The spring is read from the
 * element when it plays, so it follows the motion scheme. The element holds `from` until Motion has
 * loaded, and is shown as it is if Motion can't load or the tokens are missing.
 */
export function playSpring(element: HTMLElement, springToken: string, from: SpringFrom): Playback {
  let running: Playback | undefined;
  let stopped = false;
  const spring = readSpring(element, springToken);
  const fade = readSeconds(element, "--duration-fast");
  // The wrapper's delay, if it was given one.
  const delay = readSeconds(element, "--k-motion-delay") ?? 0;
  if (!spring || fade === null) return { stop() {} };
  const rest = () => {
    element.style.opacity = "";
    element.style.transform = "";
  };
  const transform = startTransform(from);
  if (from.opacity !== undefined) element.style.opacity = String(from.opacity);
  if (transform) element.style.transform = transform;
  const springing = {
    type: "spring",
    stiffness: spring.stiffness,
    damping: spring.damping,
    delay,
  } as const;
  loadMotion().then(({ animate }) => {
    if (stopped) return;
    running = animate(
      element,
      {
        ...(from.opacity !== undefined ? { opacity: [from.opacity, 1] } : {}),
        ...(from.scale !== undefined ? { scale: [from.scale, 1] } : {}),
        ...(from.x !== undefined ? { x: [from.x, 0] } : {}),
        ...(from.y !== undefined ? { y: [from.y, 0] } : {}),
        ...(from.rotate !== undefined ? { rotate: [from.rotate, 0] } : {}),
      },
      {
        opacity: { duration: fade, ease: "linear", delay },
        scale: springing,
        x: springing,
        y: springing,
        rotate: springing,
      },
    );
  }, rest);
  return {
    stop() {
      stopped = true;
      running?.stop();
      // Stopped early (unmounted, or motion became reduced): show the end state.
      rest();
    },
  };
}

/**
 * `pop`: fades in while it scales up on the `--spring-bouncy` spring, which overshoots a little,
 * after the wrapper's `delay`.
 * Hidden until Motion has loaded; shown at once if it can't load or the spring token is missing.
 */
export function playPop(element: HTMLElement): Playback {
  return playSpring(element, "--spring-bouncy", { opacity: 0, scale: 0.6 });
}

/**
 * `flip`: turns the card to its back face over `--duration-slower` with `--ease-standard`, seen
 * from `--perspective-near`, or over the `duration`, `ease` and `delay` the wrapper was given. The card
 * ends on its back face even if Motion can't load.
 */
export function playFlip(element: HTMLElement): Playback {
  let running: Playback | undefined;
  let stopped = false;
  const duration =
    readSeconds(element, "--k-motion-duration") ?? readSeconds(element, "--duration-slower");
  const ease =
    token(element, "--k-motion-ease") === "linear"
      ? "linear"
      : (readCubicBezier(element, "--k-motion-ease") ??
        readCubicBezier(element, "--ease-standard"));
  const perspective = token(element, "--perspective-near");
  const delay = readSeconds(element, "--k-motion-delay") ?? 0;
  if (duration === null || !ease || !perspective) return { stop() {} };
  const turn = (degrees: number) => `perspective(${perspective}) rotateY(${degrees}deg)`;
  const showBack = () => {
    if (!stopped) element.style.transform = turn(180);
  };
  loadMotion().then(({ animate }) => {
    if (stopped) return;
    const animation = animate(
      element,
      { transform: [turn(0), turn(180)] },
      { duration, ease, delay },
    );
    running = animation;
    animation.finished.then(showBack, () => {});
  }, showBack);
  return {
    stop() {
      stopped = true;
      running?.stop();
      element.style.transform = "";
    },
  };
}
