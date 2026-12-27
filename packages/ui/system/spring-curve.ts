// Springs for the Web Animations API: a spring token (`--spring-snappy: 500 32`, stiffness and
// damping) worked out once into a `linear()` easing and the time it takes to settle, so an element
// moves on a real spring without a frame-by-frame loop in script. The registry build inlines what
// an item uses.

/** A spring as the browser plays it: its easing and how long it runs, in ms. */
export type SpringCurve = { easing: string; duration: number };

/** The spring token's stiffness and damping on an element, or the fallback where it isn't set. */
export const readSpringToken = (
  element: Element | null,
  name: string,
  fallback: readonly [number, number] = [500, 32],
): [number, number] => {
  const parts = element
    ? getComputedStyle(element).getPropertyValue(name).trim().split(/\s+/).map(Number)
    : [];
  const [stiffness, damping] = parts;
  return Number.isFinite(stiffness) && Number.isFinite(damping) && parts.length === 2
    ? [stiffness as number, damping as number]
    : [fallback[0], fallback[1]];
};

/**
 * A spring from 0 to 1 (mass 1) as a `linear()` easing, sampled until it settles. `velocity` is
 * the start speed in travels per second, so a throw carries on into the spring. `bounce` from 0 to
 * 1 loosens the damping: 0 keeps the token's own, 1 lets it swing well past and back.
 */
export const springCurve = (
  [stiffness, damping]: readonly [number, number],
  velocity = 0,
  bounce = 0,
): SpringCurve => {
  const loose = damping * (1 - Math.min(1, Math.max(0, bounce)) * 0.8);
  const step = 1 / 240;
  const points: number[] = [];
  let x = 1;
  let speed = -velocity;
  let time = 0;
  // Sampled every 1/60 s, stepped at 1/240 s so a stiff spring stays stable.
  while (time < 3 && (Math.abs(x) > 0.0015 || Math.abs(speed) > 0.02 || points.length < 2)) {
    if (Math.round(time * 240) % 4 === 0) points.push(1 - x);
    speed += (-stiffness * x - loose * speed) * step;
    x += speed * step;
    time += step;
  }
  points.push(1);
  return {
    easing: `linear(${points.map((point) => Math.round(point * 1000) / 1000).join(",")})`,
    duration: Math.max(1, Math.round(time * 1000)),
  };
};

/** A duration token on the element in ms, or the fallback where the page doesn't set it. */
export const tokenMs = (element: Element | null, name: string, fallback: number): number => {
  const value = element ? getComputedStyle(element).getPropertyValue(name).trim() : "";
  const number = Number.parseFloat(value);
  if (!Number.isFinite(number)) return fallback;
  return value.endsWith("ms") ? number : number * 1000;
};

/** An easing token on the element, such as `--ease-standard`, or the fallback where it isn't set. */
export const tokenEase = (element: Element | null, name: string, fallback = "ease-out"): string =>
  (element ? getComputedStyle(element).getPropertyValue(name).trim() : "") || fallback;
