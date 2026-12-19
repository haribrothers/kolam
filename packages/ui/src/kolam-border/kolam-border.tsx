"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { clamp, useQuietMask } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { kolamBorderPresets } from "./presets";
import {
  borderDrawing,
  type KolamBorderLook,
  type KolamBorderProps,
  kolamBorderKeyframes,
  kolamBorderStyles,
} from "./styles";

/**
 * A threshold kolam along an edge of its content, like the one drawn before a doorway. It draws from
 * start to end when it first comes into view, over `--duration-trace`, and stays; a resize redraws it
 * without playing again. Behind content marked `data-quiet` it is softened, so text there stays
 * readable. With reduced motion it is there from the start.
 */
export function KolamBorder(props: KolamBorderProps) {
  const {
    side = "bottom",
    pattern = "sikku",
    depth = 48,
    lineWidth = 2,
    color = "accent",
    dotColor = "chart-4",
    strength = 0.9,

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, kolamBorderPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = kolamBorderStyles();
  const look: KolamBorderLook = {
    side,
    pattern,
    depth: clamp(depth, 24, 160),
    lineWidth: clamp(lineWidth, 1, 5),
    color,
    dotColor,
    strength: clamp(strength, 0, 1),
  };
  useQuietMask(
    own,
    layer,
    [color, dotColor].map(tokenColor),
    { quietZone, quietPadding, quietFeather, quietShape },
    { most: Math.max(0.01, look.strength) },
  );
  const [width, setWidth] = useState(0);
  // It draws once it has been seen, and is never taken back.
  const [drawn, setDrawn] = useState(false);
  if (onScreen && width > 0 && !drawn) setDrawn(true);
  useEffect(() => {
    const box = own.current;
    if (!box) return;
    const measure = () => setWidth(box.clientWidth);
    measure();
    if (typeof ResizeObserver !== "function") return;
    const watcher = new ResizeObserver(measure);
    watcher.observe(box);
    return () => watcher.disconnect();
  }, []);
  const { lines, dots } = borderDrawing(look, width);
  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="kolam-border"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      data-drawn={drawn ? "" : undefined}
      className={styles.root({ className })}
    >
      <style href="kolam-kolam-border" precedence="kolam">
        {kolamBorderKeyframes}
      </style>
      <div
        ref={layer}
        aria-hidden="true"
        className={styles.layer()}
        style={{ "--k-depth": `${look.depth}px`, opacity: look.strength } as CSSProperties}
      >
        {width > 0
          ? (look.side === "both" ? (["top", "bottom"] as const) : [look.side]).map((edge) => (
              <svg key={edge} aria-hidden="true" data-side={edge} className={styles.band()}>
                {dots.map(([x, y, r], index) => (
                  <circle
                    // The dots follow the edge, so their place is their identity.
                    key={index}
                    cx={x}
                    cy={y}
                    r={r}
                    fill={tokenColor(dotColor)}
                    className={styles.dot()}
                    style={{ "--k-at": (x / width).toFixed(3) } as CSSProperties}
                  />
                ))}
                {lines.map((d, index) => (
                  <path
                    key={index}
                    d={d}
                    pathLength={1}
                    stroke={tokenColor(color)}
                    strokeWidth={look.lineWidth}
                    className={styles.line()}
                  />
                ))}
              </svg>
            ))
          : null}
      </div>
      {children}
    </div>
  );
}
