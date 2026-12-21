// Springs for the Web Animations API: a spring token (--spring-snappy, --spring-gentle,
// --spring-bouncy, written as "stiffness damping") becomes a `linear()` easing and the time the
// spring takes to settle, so a moment can overshoot and settle the way the motion scheme says.
// The registry build inlines what a component uses.

/** A spring token's stiffness and damping, read from an element; the fallback when unset. */
export const readSpring = (
  element: Element,
  token: "--spring-snappy" | "--spring-gentle" | "--spring-bouncy",
  fallback: [number, number],
): [number, number] => {
  const [stiffness, damping] = getComputedStyle(element)
    .getPropertyValue(token)
    .trim()
    .split(/\s+/)
    .map(Number);
  return stiffness && damping ? [stiffness, damping] : fallback;
};

/**
 * The easing and duration of a spring of unit mass from 0 to 1: a `linear()` curve sampled until
 * it settles within 0.1% of its target, and that time in ms.
 */
export const springEasing = ([stiffness, damping]: [number, number]): {
  easing: string;
  duration: number;
} => {
  const step = 1 / 240;
  let x = 0;
  let v = 0;
  let t = 0;
  const points: number[] = [0];
  let still = 0;
  while (t < 3 && still < 12) {
    for (let i = 0; i < 4; i++) {
      const a = -stiffness * (x - 1) - damping * v;
      v += a * step;
      x += v * step;
      t += step;
    }
    points.push(x);
    still = Math.abs(x - 1) < 0.001 && Math.abs(v) < 0.01 ? still + 1 : 0;
  }
  points[points.length - 1] = 1;
  return {
    easing: `linear(${points.map((point) => Math.round(point * 1000) / 1000).join(",")})`,
    duration: Math.round(t * 1000),
  };
};

/** Whether motion is reduced for an element: `data-reduced-motion` on it or an ancestor, else the system. */
export const springReduced = (element: Element): boolean => {
  if (element.closest('[data-reduced-motion="always"]')) return true;
  if (element.closest('[data-reduced-motion="never"]')) return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
};

/** A duration token on an element, in ms, or the fallback when it isn't set. */
export const readMs = (element: Element, token: string, fallback: number): number => {
  const value = getComputedStyle(element).getPropertyValue(token).trim();
  const number = Number.parseFloat(value);
  if (!Number.isFinite(number)) return fallback;
  return value.endsWith("ms") ? number : number * 1000;
};
