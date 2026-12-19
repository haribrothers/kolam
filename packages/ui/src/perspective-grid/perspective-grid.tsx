"use client";

import { type CSSProperties, useRef } from "react";
import { clamp, useQuietMask } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { perspectiveGridPresets } from "./presets";
import {
  floorPace,
  type PerspectiveGridLook,
  type PerspectiveGridProps,
  perspectiveGridKeyframes,
  perspectiveGridStyles,
} from "./styles";

/**
 * A grid floor behind its content that recedes to a horizon with `--perspective` and moves slowly
 * toward the viewer. `scan` sends a soft band of light across it every 6 s. Behind content marked
 * `data-quiet` it is softened, so text there stays readable. It stops off screen and in a hidden tab;
 * with reduced motion the floor holds still.
 */
export function PerspectiveGrid(props: PerspectiveGridProps) {
  const {
    sides = "floor",
    size = 80,
    lineWidth = 1.5,
    horizon = 42,
    glow = 0.4,
    scan = false,
    color = "accent",
    glowColor = "accent",
    strength = 0.7,
    speed = 1,

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, perspectiveGridPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = perspectiveGridStyles();
  const look: PerspectiveGridLook = {
    sides,
    size: clamp(size, 30, 200),
    lineWidth: clamp(lineWidth, 0.5, 4),
    horizon: clamp(horizon, 15, 80),
    glow: clamp(glow, 0, 1),
    scan,
    color,
    glowColor,
    strength: clamp(strength, 0, 1),
    speed: clamp(speed, 0.2, 4),
  };
  useQuietMask(
    own,
    layer,
    [color, glowColor].map(tokenColor),
    { quietZone, quietPadding, quietFeather, quietShape },
    { most: Math.max(0.01, look.strength) },
  );
  const meet = sides === "both" ? 50 : look.horizon;
  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="perspective-grid"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
    >
      <style href="kolam-perspective-grid" precedence="kolam">
        {perspectiveGridKeyframes}
      </style>
      <div
        ref={layer}
        aria-hidden="true"
        className={styles.layer()}
        style={
          {
            "--k-color": tokenColor(color),
            "--k-glow": tokenColor(glowColor),
            "--k-size": `${look.size}px`,
            "--k-line": `${look.lineWidth}px`,
            "--k-horizon": `${meet}%`,
            "--k-every": floorPace(look).toFixed(4),
            opacity: look.strength,
          } as CSSProperties
        }
      >
        {look.glow > 0 ? <div className={styles.glow()} style={{ opacity: look.glow }} /> : null}
        {(sides === "both" ? (["floor", "ceiling"] as const) : (["floor"] as const)).map((side) => (
          <div key={side} data-side={side} className={styles.side()}>
            <div className={styles.plane()} />
            {scan ? <div data-scan="" className={styles.scan()} /> : null}
          </div>
        ))}
      </div>
      {children}
    </div>
  );
}
