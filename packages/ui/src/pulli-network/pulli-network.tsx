"use client";

import { useRef } from "react";
import { clamp, useBackground } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { pulliNetworkPresets } from "./presets";
import { type PulliNetworkLook, type PulliNetworkProps, pulliNetworkStyles } from "./styles";

/**
 * Pulli dots that drift slowly behind its content. Where two come close, curved kolam strokes join
 * them and thin as they part; the pointer gathers the dots toward it. Behind content marked
 * `data-quiet` they are softened, so text there stays readable. They stop off screen and in a hidden
 * tab; with reduced motion the network holds still.
 */
export function PulliNetwork(props: PulliNetworkProps) {
  const {
    count = 80,
    reach = 180,
    curve = 0.6,
    dotSize = 3,
    lineWidth = 2,
    pointer = "gather",
    speed = 1,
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
  } = withPreset(props, pulliNetworkPresets);
  const own = useRef<HTMLDivElement | null>(null);

  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = pulliNetworkStyles();
  const look: PulliNetworkLook = {
    count: clamp(count, 20, 200),
    reach: clamp(reach, 60, 260),
    curve: clamp(curve, 0, 1),
    dotSize: clamp(dotSize, 1, 8),
    lineWidth: clamp(lineWidth, 0.5, 4),
    pointer,
    speed: clamp(speed, 0, 3),
    color,
    dotColor,
    strength: clamp(strength, 0, 1),
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas } = useBackground(
    own,
    () => import("./pulli-network.engine").then((engine) => engine.createPulliNetwork),
    { settings: look, quiet, running: onScreen, still },
  );

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="pulli-network"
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
