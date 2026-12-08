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

/** Something that can be stopped: a running Motion animation. */
export interface Playback {
  stop(): void;
}

/**
 * `pop`: fades in while it scales up on the `--spring-bouncy` spring, which overshoots a little.
 * Hidden until Motion has loaded; shown at once if it can't load or the spring token is missing.
 */
export function playPop(element: HTMLElement): Playback {
  let running: Playback | undefined;
  let stopped = false;
  const spring = readSpring(element, "--spring-bouncy");
  const fade = readSeconds(element, "--duration-fast");
  if (!spring || fade === null) return { stop() {} };
  element.style.opacity = "0";
  loadMotion().then(
    ({ animate }) => {
      if (stopped) return;
      running = animate(
        element,
        { opacity: [0, 1], scale: [0.6, 1] },
        {
          opacity: { duration: fade, ease: "linear" },
          scale: { type: "spring", stiffness: spring.stiffness, damping: spring.damping },
        },
      );
    },
    () => {
      element.style.opacity = "";
    },
  );
  return {
    stop() {
      stopped = true;
      running?.stop();
      // Stopped early (unmounted, or motion became reduced): show the end state.
      element.style.opacity = "";
      element.style.transform = "";
    },
  };
}
