"use client";

import { useRef } from "react";
import { clamp, useBackground } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { scanSweepPresets } from "./presets";
import { type ScanSweepLook, type ScanSweepProps, samplePoints, scanSweepStyles } from "./styles";

/**
 * A radar arm that sweeps round behind its content once every 4 s; each of its `points` pings as the
 * arm passes and fades over 1.6 s. `style="beam"` scans straight across instead. Behind content
 * marked `data-quiet` it is softened, so text there stays readable. It stops off screen and in a
 * hidden tab; with reduced motion it holds one still frame.
 */
export function ScanSweep(props: ScanSweepProps) {
  const {
    style = "round",
    rings = 4,
    trail = 0.35,
    size = 1.1,
    pointSize = 3.5,
    color = "accent",
    pointColor = "chart-4",
    strength = 0.8,
    speed = 1,
    points = samplePoints,
    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, scanSweepPresets);
  const own = useRef<HTMLDivElement | null>(null);

  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = scanSweepStyles();
  const look: ScanSweepLook = {
    style,
    rings: clamp(rings, 0, 8),
    trail: clamp(trail, 0.05, 1),
    size: clamp(size, 0.3, 1.5),
    pointSize: clamp(pointSize, 1, 8),
    color,
    pointColor,
    strength: clamp(strength, 0, 1),
    speed: clamp(speed, 0, 3),
    points,
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas } = useBackground(
    own,
    () => import("./scan-sweep.engine").then((engine) => engine.createScanSweep),
    { settings: look, quiet, running: onScreen, still },
  );

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="scan-sweep"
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
