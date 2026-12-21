"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { pulliLoaderPresets } from "./presets";
import {
  PULLI_LOADER_DELAY,
  type PulliLoaderProps,
  pulliLoaderKeyframes,
  pulliLoaderStyles,
} from "./styles";

/**
 * Kolam pulli dots in a row or a grid that brighten from the faint text colour to the accent in a
 * wave while work runs: a status region that says "Loading" (or its label). It waits `delay` ms
 * (300 by default) before it appears, so work that ends sooner never shows it. With reduced
 * motion the wave runs three times slower; it stops off screen and in a hidden tab.
 */
export function PulliLoader(props: PulliLoaderProps) {
  const {
    layout = "row",
    dots: asked = 5,
    size = 40,
    color = "accent",
    label = "Loading",
    delay = PULLI_LOADER_DELAY,
    className,
    style,
    ref,
    ...rest
  } = withPreset(props, pulliLoaderPresets);
  const own = useRef<HTMLSpanElement | null>(null);
  const slow = useStill(own);
  const onScreen = useOnScreen(own);
  const [shown, setShown] = useState(delay <= 0);
  useEffect(() => {
    if (delay <= 0) return setShown(true);
    const timer = setTimeout(() => setShown(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  const dots = Math.round(Math.min(9, Math.max(3, asked)));
  const grid = layout === "grid";
  // The row is `size` wide; the grid fits `size` on each side. Dots take half their pitch.
  const pitch = size / (grid ? dots : 5);
  const across = dots;
  const down = grid ? dots : 1;
  const styles = pulliLoaderStyles();
  const cells: { key: string; at: number }[] = [];
  for (let y = 0; y < down; y++) {
    for (let x = 0; x < across; x++) {
      // Corner to corner on a grid; along the row otherwise. The wave lights about a third at once.
      const step = grid ? (x + y) / (2 * (dots - 1)) : x / (dots - 1);
      cells.push({ key: `${x} ${y}`, at: step * 0.55 });
    }
  }
  return (
    <span
      {...rest}
      ref={shareRef(own, ref)}
      role="status"
      data-slot="pulli-loader"
      data-layout={layout}
      data-motion-essential=""
      data-shown={shown ? "" : undefined}
      data-slow={slow ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
      style={
        {
          gridTemplateColumns: `repeat(${across}, ${pitch}px)`,
          gridAutoRows: `${pitch}px`,
          "--k-line": tokenColor(color),
          "--k-rest": "var(--faint-foreground)",
          ...style,
        } as CSSProperties
      }
    >
      {shown ? (
        <>
          <style href="pulli-loader" precedence="kolam">
            {pulliLoaderKeyframes}
          </style>
          {cells.map(({ key, at }) => (
            <span
              key={key}
              aria-hidden="true"
              className={styles.dot()}
              style={{ width: pitch / 2, height: pitch / 2 }}
            >
              <span className={styles.lit()} style={{ "--k-at": at } as CSSProperties} />
            </span>
          ))}
          <span className="sr-only">{label}</span>
        </>
      ) : null}
    </span>
  );
}
