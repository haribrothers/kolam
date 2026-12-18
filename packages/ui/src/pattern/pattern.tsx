"use client";

import { useId, useRef } from "react";
import { useQuietMask } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { patternPresets } from "./presets";
import { type PatternProps, patternDot, patternStyles, patternTiles } from "./styles";

/**
 * A still pattern behind its content: pulli dots, dots, a grid, kolam loops or hexagons. Behind
 * content marked `data-quiet` it is softened, so text there stays readable.
 */
export function Pattern(props: PatternProps) {
  const {
    kind = "pulli",
    size = 24,
    thickness = 1,
    fade = "none",
    color = "faint-foreground",
    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, patternPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const id = useId();
  const styles = patternStyles({ fade });
  const { width, height, lines, dots } = patternTiles[kind];
  const cell = Math.min(80, Math.max(12, size));
  const thick = Math.min(4, Math.max(0.5, thickness)) / cell;
  useQuietMask(own, layer, [tokenColor(color)], {
    quietZone,
    quietPadding,
    quietFeather,
    quietShape,
  });
  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="pattern"
      data-still=""
      className={styles.root({ className })}
    >
      <div ref={layer} aria-hidden="true" className={styles.layer()}>
        <svg aria-hidden="true" className={styles.svg()}>
          <pattern
            id={id}
            width={width}
            height={height}
            patternUnits="userSpaceOnUse"
            patternTransform={`scale(${cell})`}
          >
            {lines ? (
              <path d={lines} fill="none" stroke={tokenColor(color)} strokeWidth={thick} />
            ) : null}
            {dots?.map(([x, y]) => (
              <circle
                key={`${x} ${y}`}
                cx={x}
                cy={y}
                r={thick * patternDot}
                fill={tokenColor(color)}
              />
            ))}
          </pattern>
          <rect width="100%" height="100%" fill={`url(#${id})`} />
        </svg>
      </div>
      {children}
    </div>
  );
}
