"use client";

import { useRef } from "react";
import { clamp, useBackground } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { loomWeavePresets } from "./presets";
import { type LoomWeaveLook, type LoomWeaveProps, loomWeaveStyles } from "./styles";

/**
 * Cloth that weaves itself behind its content: a shuttle carries threads in theme colours over and
 * under each other, row by row, until the cloth fills the box. It holds, then starts again. Behind
 * content marked `data-quiet` it is softened, so text there stays readable. It stops off screen and
 * in a hidden tab; with reduced motion the finished cloth shows.
 */
export function LoomWeave(props: LoomWeaveProps) {
  const {
    weave = "plain",
    size = 14,
    color = "accent",
    color2 = "chart-4",
    color3 = "chart-3",
    strength = 0.8,
    speed = "normal",

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, loomWeavePresets);
  const own = useRef<HTMLDivElement | null>(null);

  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = loomWeaveStyles();
  const look: LoomWeaveLook = {
    weave,
    size: clamp(size, 6, 40),
    color,
    color2,
    color3,
    strength: clamp(strength, 0, 1),
    speed,
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas } = useBackground(
    own,
    () => import("./loom-weave.engine").then((engine) => engine.createLoomWeave),
    { settings: look, quiet, running: onScreen, still },
  );

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="loom-weave"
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
