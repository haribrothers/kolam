"use client";

import { type CSSProperties, useLayoutEffect, useRef, useState } from "react";
import { tokenColor } from "../../system/color";
import { useStill } from "../../system/effect";
import { kolamPatterns, kolamViewBox } from "../../system/kolam";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { kolamPatternPresets } from "./presets";
import {
  type KolamPatternProps,
  kolamPatternKeyframes,
  kolamPatternShares,
  kolamPatternStyles,
} from "./styles";

/**
 * The page's one trace: the animated pattern that traces, for as long as it stays mounted. A
 * pattern that mounts while another holds it renders already drawn.
 */
let tracing: symbol | null = null;

/**
 * True while this pattern may trace: it asks for the page's one trace when it mounts and keeps
 * it until it unmounts. Until then it counts as tracing, so the first pattern's trace starts with
 * the page's first paint and the others turn drawn before the next one.
 */
function usePageTrace(wants: boolean): boolean {
  const [turn, setTurn] = useState<boolean | undefined>(undefined);
  useLayoutEffect(() => {
    if (!wants) return;
    if (tracing !== null) {
      setTurn(false);
      return;
    }
    const own = Symbol("kolam-pattern");
    tracing = own;
    setTurn(true);
    return () => {
      if (tracing === own) tracing = null;
      setTurn(undefined);
    };
  }, [wants]);
  return wants && turn !== false;
}

/**
 * A kolam pattern drawn on its pulli dots: the dots in the foreground colour and one continuous
 * line in the accent (or `lineColor`). `animate` traces the line once over --duration-trace and
 * leaves it drawn; only the first pattern on a page traces, later ones render drawn. `unfinished`
 * draws a quarter of the line and stops there. It is decorative, hidden from screen readers, and
 * shows its final frame at once with reduced motion.
 */
export function KolamPattern(props: KolamPatternProps) {
  const {
    name = "lotus",
    animate = false,
    unfinished = false,
    lineColor = "accent",
    className,
    style,
    ref,
    ...rest
  } = withPreset(props, kolamPatternPresets);
  const own = useRef<HTMLSpanElement | null>(null);
  const still = useStill(own);
  const traces = usePageTrace(animate && !still);
  const pattern = kolamPatterns[name];
  const styles = kolamPatternStyles();
  return (
    <span
      {...rest}
      ref={shareRef(own, ref)}
      aria-hidden="true"
      data-slot="kolam-pattern"
      data-pattern={name}
      data-unfinished={unfinished ? "" : undefined}
      data-tracing={traces ? "" : undefined}
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
      style={
        {
          "--k-line": tokenColor(lineColor),
          "--k-share": unfinished ? kolamPatternShares.unfinished : kolamPatternShares.finished,
          ...style,
        } as CSSProperties
      }
    >
      <style href="kolam-pattern" precedence="kolam">
        {kolamPatternKeyframes}
      </style>
      <svg viewBox={kolamViewBox} aria-hidden="true" className={styles.art()}>
        <g className={styles.dots()}>
          {pattern.dots.map(([x, y]) => (
            <circle key={`${x} ${y}`} cx={x} cy={y} r={1.2} />
          ))}
        </g>
        {unfinished ? <path d={pattern.line} className={styles.track()} /> : null}
        <path d={pattern.line} pathLength={1} className={styles.line()} />
      </svg>
    </span>
  );
}
