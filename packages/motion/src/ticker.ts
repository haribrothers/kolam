import { type RefObject, useEffect, useRef, useState } from "react";
import { type ReducedMotionSetting, useReducedMotion } from "./config";
import { readCubicBezier, readSeconds } from "./javascript";

/** Where a `cubic-bezier(x1, y1, x2, y2)` curve is at time `t` (0 to 1). */
function ease([x1, y1, x2, y2]: readonly number[], t: number): number {
  const at = (a: number, b: number, s: number) =>
    3 * a * s * (1 - s) ** 2 + 3 * b * s ** 2 * (1 - s) + s ** 3;
  // Find the curve's own parameter for time t by halving, then read its progress.
  let low = 0;
  let high = 1;
  for (let i = 0; i < 20; i++) {
    const mid = (low + high) / 2;
    if (at(x1 as number, x2 as number, mid) < t) low = mid;
    else high = mid;
  }
  return at(y1 as number, y2 as number, (low + high) / 2);
}

export interface NumberTickerOptions {
  /** The number shown before the first roll. Defaults to `value`, so nothing rolls on mount. */
  from?: number;
  /** `user` (default) follows the system setting and `MotionConfig`; `always` never rolls. */
  reducedMotion?: ReducedMotionSetting;
  /** While true the number holds where it is, and rolls on once it is false: off screen, say. */
  paused?: boolean;
}

/**
 * The number to show while `value` changes: it rolls from the number on show to the new value over
 * `--duration-tick` with `--ease-standard`, read from `element`. With reduced motion or without the
 * tokens it jumps straight to the new value.
 */
export function useNumberTicker(
  value: number,
  element: RefObject<HTMLElement | null>,
  { from, reducedMotion, paused = false }: NumberTickerOptions = {},
): number {
  const reduced = useReducedMotion(reducedMotion);
  const [shown, setShown] = useState(from ?? value);
  const current = useRef(shown);
  useEffect(() => {
    const start = current.current;
    const node = element.current;
    const seconds = node && readSeconds(node, "--duration-tick");
    const curve = node && readCubicBezier(node, "--ease-standard");
    const show = (number: number) => {
      current.current = number;
      setShown(number);
    };
    if (reduced || !seconds || !curve) return show(value);
    if (paused || start === value) return;
    const began = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - began) / (seconds * 1000));
      show(t === 1 ? value : start + (value - start) * ease(curve, t));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, element, reduced, paused]);
  return shown;
}
