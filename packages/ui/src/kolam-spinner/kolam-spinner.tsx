"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { kolamPatterns, kolamViewBox } from "../../system/kolam";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { kolamSpinnerPresets } from "./presets";
import {
  KOLAM_SPINNER_DELAY,
  type KolamSpinnerProps,
  kolamSpinnerKeyframes,
  kolamSpinnerStyles,
} from "./styles";

const lotus = kolamPatterns.lotus;

/**
 * A kolam loop traced round its pulli dots while something loads: a status region that says
 * "Loading" (or its label). It waits `delay` ms (300 by default) before it appears, so a load that
 * ends sooner never shows or announces it. With reduced motion it keeps turning, three times
 * slower; it stops while off screen or in a hidden tab.
 */
export function KolamSpinner(props: KolamSpinnerProps) {
  const {
    size = 40,
    label = "Loading",
    color = "accent",
    delay = KOLAM_SPINNER_DELAY,
    className,
    style,
    ref,
    ...rest
  } = withPreset(props, kolamSpinnerPresets);
  const own = useRef<HTMLSpanElement | null>(null);
  const slow = useStill(own);
  const onScreen = useOnScreen(own);
  const [shown, setShown] = useState(delay <= 0);

  useEffect(() => {
    if (delay <= 0) {
      setShown(true);
      return;
    }
    const timer = setTimeout(() => setShown(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  const styles = kolamSpinnerStyles({ size: String(size) as "24" | "40" | "64" });
  return (
    // The status region is there from the start, empty until the spinner appears, so its label is
    // announced once, when it shows.
    <span
      {...rest}
      ref={shareRef(own, ref)}
      role="status"
      data-slot="kolam-spinner"
      data-motion-essential=""
      data-shown={shown ? "" : undefined}
      data-slow={slow ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
      style={{ "--k-line": tokenColor(color), ...style } as CSSProperties}
    >
      {shown ? (
        <>
          <style href="kolam-spinner" precedence="kolam">
            {kolamSpinnerKeyframes}
          </style>
          <svg viewBox={kolamViewBox} aria-hidden="true" className={styles.art()}>
            <g className={styles.dots()}>
              {lotus.dots.map(([x, y]) => (
                <circle key={`${x} ${y}`} cx={x} cy={y} r={1.2} />
              ))}
            </g>
            <path d={lotus.line} className={styles.track()} />
            <path d={lotus.line} pathLength={1} className={styles.run()} />
          </svg>
          <span className="sr-only">{label}</span>
        </>
      ) : null}
    </span>
  );
}
