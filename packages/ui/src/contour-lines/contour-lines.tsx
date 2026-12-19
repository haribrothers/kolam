"use client";

import { useRef } from "react";
import { clamp, useBackground, useQuietMask } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { contourLinesPresets } from "./presets";
import {
  type ContourLinesLook,
  type ContourLinesProps,
  contourLinesColors,
  contourLinesStyles,
  contourPaths,
} from "./styles";

/**
 * The contour lines of a map behind its content. They draw on over `--duration-trace` when they come
 * into view, then shift slowly as the land under them changes. Behind content marked `data-quiet`
 * they are softened, so text there stays readable. They stop off screen and in a hidden tab; with
 * reduced motion they are there from the start, still. Where a canvas can't be drawn, a still SVG
 * shows.
 */
export function ContourLines(props: ContourLinesProps) {
  const {
    lines = 24,
    scale = 420,
    lineWidth = 1,
    color = "faint-foreground",
    color2 = "faint-foreground",
    strength = 0.8,
    speed = 1,

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, contourLinesPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = contourLinesStyles();
  const look: ContourLinesLook = {
    lines: clamp(lines, 8, 60),
    scale: clamp(scale, 100, 900),
    lineWidth: clamp(lineWidth, 0.5, 3),
    color,
    color2,
    strength: clamp(strength, 0, 1),
    speed: clamp(speed, 0, 3),
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas, failed } = useBackground(
    own,
    () => import("./contour-lines.engine").then((engine) => engine.createContourLines),
    { settings: look, quiet, running: onScreen, still },
  );
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(own, layer, contourLinesColors(look), quiet, { on: failed });

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="contour-lines"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
    >
      <div ref={layer} aria-hidden="true" className={styles.layer()}>
        {failed ? (
          <svg
            data-fallback=""
            aria-hidden="true"
            viewBox="0 0 100 60"
            preserveAspectRatio="xMidYMid slice"
            className={styles.fallback()}
            style={{ opacity: look.strength }}
          >
            {contourPaths(look.lines).map((d, index) => (
              <path
                key={d}
                d={d}
                fill="none"
                stroke={tokenColor(index % 2 ? color2 : color)}
                strokeWidth={look.lineWidth}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
        ) : (
          <canvas ref={canvas} className={styles.canvas()} />
        )}
      </div>
      {children}
    </div>
  );
}
