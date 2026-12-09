"use client";

import { type CSSProperties, useRef } from "react";
import { tokenColor } from "../../system/color";
import { shareRef, useOnScreen, useStill } from "../../system/effect";
import {
  type PulliFieldProps,
  pulliDotSizes,
  pulliFieldStyles,
  pulliKeyframes,
  pulliWaveSpeeds,
} from "./styles";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * A kolam dot grid behind its content, with waves rippling out from the centre: each crest lights
 * the dots in the crest colour (the accent by default), then they settle back to the dot colour.
 * It stops off screen and in a hidden tab; with reduced motion every dot rests.
 */
export function PulliField({
  columns = 15,
  rows = 9,
  dotSize = 6,
  dotColor = "faint-foreground",
  waveSpeed = "normal",
  crest = "accent",
  className,
  style,
  children,
  ref,
  ...props
}: PulliFieldProps) {
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = pulliFieldStyles();
  const middle = [(columns - 1) / 2, (rows - 1) / 2] as const;
  const dots = Array.from({ length: columns * rows }, (_, index) => {
    const x = (index % columns) - middle[0];
    const y = Math.floor(index / columns) - middle[1];
    return Math.round(Math.hypot(x, y));
  });
  return (
    <div
      {...props}
      ref={shareRef(own, ref)}
      data-slot="pulli-field"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
      style={
        {
          "--k-columns": columns,
          "--k-rows": rows,
          "--k-dot-size": `${clamp(dotSize, pulliDotSizes.min, pulliDotSizes.max)}px`,
          "--k-dot": `var(--${dotColor})`,
          "--k-wave": pulliWaveSpeeds[waveSpeed],
          "--k-crest": tokenColor(crest),
          ...style,
        } as CSSProperties
      }
    >
      <style href="kolam-pulli" precedence="kolam">
        {pulliKeyframes}
      </style>
      <div aria-hidden="true" className={styles.grid()}>
        {dots.map((ring, index) => (
          <span
            // The dots never move or reorder, so their place is their identity.
            key={index}
            className={styles.dot()}
            style={{ "--k-ring": ring } as CSSProperties}
          />
        ))}
      </div>
      {children}
    </div>
  );
}
