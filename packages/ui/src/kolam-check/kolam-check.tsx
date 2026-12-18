"use client";

import { useEffect, useRef, useState } from "react";
import { useStill } from "../../system/effect";
import { kolamLoop, kolamViewBox } from "../../system/kolam";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { kolamCheckPresets } from "./presets";
import {
  type KolamCheckProps,
  kolamCheckKeyframes,
  kolamCheckStyles,
  kolamCheckTiming,
} from "./styles";

/** The tick inside the loop. */
const tick = "M10.5 16.5L14.5 20.5L22 12";

/** A duration token on the element, in ms, or the fallback when the page doesn't set it. */
function readDuration(element: Element | null, token: { token: string; fallback: number }) {
  if (!element) return token.fallback;
  const value = getComputedStyle(element).getPropertyValue(token.token).trim();
  const number = Number.parseFloat(value);
  if (!Number.isFinite(number)) return token.fallback;
  return value.endsWith("ms") ? number : number * 1000;
}

/**
 * A kolam loop that traces in --duration-slower, then a check mark drawn inside it, in the
 * success colour. When the check is drawn its label is announced once through a polite live
 * region. With reduced motion it shows its final frame at once.
 */
export function KolamCheck(props: KolamCheckProps) {
  const {
    size = 40,
    label = "Done",
    className,
    ref,
    ...rest
  } = withPreset(props, kolamCheckPresets);
  const own = useRef<HTMLSpanElement | null>(null);
  const still = useStill(own);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    if (still) {
      setDrawn(true);
      return;
    }
    const time =
      readDuration(own.current, kolamCheckTiming.loop) +
      readDuration(own.current, kolamCheckTiming.tick);
    const timer = setTimeout(() => setDrawn(true), time);
    return () => clearTimeout(timer);
  }, [still]);

  const styles = kolamCheckStyles({ size: String(size) as "24" | "40" | "64" });
  return (
    <span
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="kolam-check"
      data-still={still ? "" : undefined}
      data-drawn={drawn ? "" : undefined}
      className={styles.root({ className })}
    >
      <style href="kolam-check" precedence="kolam">
        {kolamCheckKeyframes}
      </style>
      <svg viewBox={kolamViewBox} aria-hidden="true" className={styles.art()}>
        <path d={kolamLoop} pathLength={1} className={`${styles.line()} ${styles.loop()}`} />
        <path d={tick} pathLength={1} className={`${styles.line()} ${styles.tick()}`} />
      </svg>
      {/* Empty until the check is drawn, then the label, once: a polite live region. */}
      <span className={styles.announced()} aria-live="polite" aria-atomic="true">
        {drawn ? label : ""}
      </span>
    </span>
  );
}
