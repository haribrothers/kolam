"use client";

import { useRef } from "react";
import { clamp, useBackground } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { rippleLinesPresets } from "./presets";
import { type RippleLinesLook, type RippleLinesProps, rippleLinesStyles } from "./styles";

/**
 * Fine parallel lines behind its content that swell in slow waves. With `mode="float"` they drift
 * loose and cross each other instead. Behind content marked `data-quiet` they are softened, so text
 * there stays readable. They stop off screen and in a hidden tab; with reduced motion they hold one
 * still frame.
 */
export function RippleLines(props: RippleLinesProps) {
  const {
    mode = "swell",
    direction = "horizontal",
    lines = 42,
    lineWidth = 1,
    height = 0.5,
    speed = 1,
    color = "faint-foreground",
    color2 = "faint-foreground",
    strength = 0.8,

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, rippleLinesPresets);
  const own = useRef<HTMLDivElement | null>(null);

  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = rippleLinesStyles();
  const look: RippleLinesLook = {
    mode,
    direction,
    lines: clamp(lines, 6, 90),
    lineWidth: clamp(lineWidth, 0.5, 4),
    height: clamp(height, 0, 1),
    speed: clamp(speed, 0, 3),
    color,
    color2,
    strength: clamp(strength, 0, 1),
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas } = useBackground(
    own,
    () => import("./ripple-lines.engine").then((engine) => engine.createRippleLines),
    { settings: look, quiet, running: onScreen, still },
  );

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="ripple-lines"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
    >
      <div aria-hidden="true" className={styles.layer()}>
        <canvas ref={canvas} className={styles.canvas()} />
      </div>
      {children}
    </div>
  );
}
