"use client";

import { type CSSProperties, useRef } from "react";
import { clamp, useQuietMask } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { diyaLightsPresets } from "./presets";
import {
  type DiyaLightsLook,
  type DiyaLightsProps,
  diyaLightsKeyframes,
  diyaLightsStyles,
  flameSway,
  lampsOf,
} from "./styles";

/**
 * Small clay lamps that glow behind its content, in a row along the bottom or scattered about. Each
 * flame sways and changes brightness slowly, at a pace of its own. Behind content marked
 * `data-quiet` they are softened, so text there stays readable. They stop off screen and in a hidden
 * tab; with reduced motion the lamps are lit and still.
 */
export function DiyaLights(props: DiyaLightsProps) {
  const {
    layout = "row",
    count = 7,
    size = 72,
    glow = 0.6,
    sway = 0.5,
    speed = 1,
    color = "chart-4",
    color2 = "accent",
    lampColor = "chart-5",
    strength = 1,

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, diyaLightsPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = diyaLightsStyles();
  const look: DiyaLightsLook = {
    layout,
    count: clamp(count, 1, 24),
    size: clamp(size, 30, 160),
    glow: clamp(glow, 0, 1),
    sway: clamp(sway, 0, 1),
    speed: clamp(speed, 0.2, 2),
    color,
    color2,
    lampColor,
    strength: clamp(strength, 0, 1),
  };
  useQuietMask(
    own,
    layer,
    [color, color2, lampColor].map(tokenColor),
    { quietZone, quietPadding, quietFeather, quietShape },
    { most: Math.max(0.01, look.strength) },
  );
  const { lean, low, dim } = flameSway(look.sway);
  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="diya-lights"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
    >
      <style href="kolam-diya-lights" precedence="kolam">
        {diyaLightsKeyframes}
      </style>
      <div
        ref={layer}
        aria-hidden="true"
        className={styles.layer()}
        style={
          {
            "--k-color": tokenColor(color),
            "--k-edge": tokenColor(color2),
            "--k-lamp": tokenColor(lampColor),
            "--k-glow": look.glow,
            "--k-lean": `${lean}deg`,
            "--k-low": low,
            "--k-dim": dim,
            opacity: look.strength,
          } as CSSProperties
        }
      >
        {lampsOf(look).map((lamp, index) => (
          <div
            // The lamps never reorder, so their place is their identity.
            key={index}
            className={styles.lamp()}
            style={
              {
                "--k-x": `${(lamp.x * 100).toFixed(2)}%`,
                "--k-y": `${(lamp.y * 100).toFixed(2)}%`,
                "--k-size": `${Math.round(lamp.size)}px`,
                "--k-every": lamp.every.toFixed(3),
                "--k-ahead": lamp.ahead.toFixed(3),
              } as CSSProperties
            }
          >
            <div
              className={styles.glow({ className: styles.moves() })}
              style={{ "--k-way": "kolam-diya-glow" } as CSSProperties}
            />
            <div className={styles.bowl()} />
            <div className={styles.rim()} />
            <div
              className={styles.flame({ className: styles.moves({ className: "origin-bottom" }) })}
              style={{ "--k-way": "kolam-diya-sway" } as CSSProperties}
            >
              <div className={styles.drop({ className: styles.outer() })} />
              <div className={styles.drop({ className: styles.inner() })} />
            </div>
          </div>
        ))}
      </div>
      {children}
    </div>
  );
}
