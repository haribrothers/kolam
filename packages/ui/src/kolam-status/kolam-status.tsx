"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { kolamLoop, kolamPatterns, kolamViewBox } from "../../system/kolam";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { kolamStatusPresets } from "./presets";
import { type KolamStatusProps, kolamStatusCss, kolamStatusStyles } from "./styles";

const lotus = kolamPatterns.lotus;
/** The tick inside the loop, and the cross that takes its place on an error. */
const tick = "M10.5 16.5L14.5 20.5L22 12";
const cross = "M11.5 11.5L20.5 20.5M20.5 11.5L11.5 20.5";

/**
 * One kolam glyph that shows where a task is, changing in place: a still lotus loop while idle, a
 * line turning round it while it works, the loop traced in the success colour with a check when
 * done, and in the danger colour with a cross on an error. Each new label is announced once
 * through a polite live region. With reduced motion the states fade into each other and the
 * working line turns three times slower.
 */
export function KolamStatus(props: KolamStatusProps) {
  const {
    status = "idle",
    size = 40,
    label = "",
    color = "accent",
    className,
    style,
    ref,
    ...rest
  } = withPreset(props, kolamStatusPresets);
  const own = useRef<HTMLSpanElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  // Said once when the label (or the state under it) changes; never as the glyph first shows.
  const [said, setSaid] = useState("");
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setSaid(label);
  }, [label, status]);

  const styles = kolamStatusStyles({ size: String(size) as "24" | "40" | "64" });
  const end = status === "error" ? "var(--danger)" : "var(--success)";
  return (
    <span
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="kolam-status"
      data-status={status}
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      data-motion-essential={status === "working" ? "" : undefined}
      className={styles.root({ className })}
      style={{ "--k-line": tokenColor(color), "--k-end": end, ...style } as CSSProperties}
    >
      <style href="kolam-status" precedence="kolam">
        {kolamStatusCss}
      </style>
      <svg viewBox={kolamViewBox} aria-hidden="true" className={styles.art()}>
        {lotus.dots.map(([x, y]) => (
          <circle key={`${x} ${y}`} cx={x} cy={y} r={1.2} className="k-dot" />
        ))}
        <path d={lotus.line} className="k-petal" />
        <path d={lotus.line} pathLength={1} className="k-run" />
        <path d={kolamLoop} pathLength={1} className="k-ring" />
        <path d={tick} pathLength={1} className="k-mark k-tick" />
        <path d={cross} pathLength={1} className="k-mark k-cross" />
      </svg>
      <span className={styles.announced()} aria-live="polite" aria-atomic="true">
        {said}
      </span>
    </span>
  );
}
