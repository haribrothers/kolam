"use client";

import { useRef } from "react";
import { clamp, useBackground } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { petalDriftPresets } from "./presets";
import { type PetalDriftLook, type PetalDriftProps, petalDriftStyles } from "./styles";

/**
 * Marigold petals and jasmine flowers that drift down behind its content, turning as they fall.
 * Behind content marked `data-quiet` they are softened, so text there stays readable. They stop off
 * screen and in a hidden tab; with reduced motion the petals rest where they are.
 */
export function PetalDrift(props: PetalDriftProps) {
  const {
    petals = "both",
    count = 60,
    size = 36,
    sway = 0.5,
    wind = 0.2,
    speed = 1,
    color = "chart-4",
    color2 = "accent",
    jasmineColor = "faint-foreground",
    strength = 0.95,

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, petalDriftPresets);
  const own = useRef<HTMLDivElement | null>(null);

  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = petalDriftStyles();
  const look: PetalDriftLook = {
    petals,
    count: clamp(count, 10, 200),
    size: clamp(size, 10, 60),
    sway: clamp(sway, 0, 1),
    wind: clamp(wind, -1, 1),
    speed: clamp(speed, 0, 3),
    color,
    color2,
    jasmineColor,
    strength: clamp(strength, 0, 1),
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas } = useBackground(
    own,
    () => import("./petal-drift.engine").then((engine) => engine.createPetalDrift),
    { settings: look, quiet, running: onScreen, still },
  );

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="petal-drift"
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
