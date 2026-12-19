"use client";

import { useRef } from "react";
import { clamp, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { kolamFlowPresets } from "./presets";
import {
  type KolamFlowLook,
  type KolamFlowProps,
  kolamFlowColors,
  kolamFlowStill,
  kolamFlowStyles,
} from "./styles";

/**
 * Lines that stream across its content like kolam strands let loose, drawn with WebGL2 in theme
 * colours. Behind content marked `data-quiet` they are softened, so text there stays readable. They
 * stop off screen and in a hidden tab; with reduced motion one still frame shows. Without WebGL2 it
 * shows a still CSS version.
 */
export function KolamFlow(props: KolamFlowProps) {
  const {
    style = "lines",
    count = 28,
    lineWidth = 1.5,
    bend = 1,
    angle = -15,
    color = "accent",
    color2 = "chart-4",
    color3 = "chart-2",
    glow = 0.3,
    strength = 0.9,
    speed = 1,
    followPointer = false,

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, kolamFlowPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = kolamFlowStyles();
  const look: KolamFlowLook = {
    style,
    count: clamp(count, 6, 60),
    lineWidth: clamp(lineWidth, 0.5, 6),
    bend: clamp(bend, 0, 2),
    angle: clamp(angle, -90, 90),
    color,
    color2,
    color3,
    glow: clamp(glow, 0, 1),
    strength: clamp(strength, 0, 1),
    speed: clamp(speed, 0, 3),
    followPointer,
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas, failed } = useBackground(
    own,
    () => import("./kolam-flow.engine").then((engine) => engine.createKolamFlow),
    { settings: look, quiet, running: onScreen, still },
  );
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(own, layer, kolamFlowColors(look), quiet, { on: failed });

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="kolam-flow"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
    >
      <div ref={layer} aria-hidden="true" className={styles.layer()}>
        {failed ? (
          <div data-fallback="" className={styles.fallback()} style={kolamFlowStill(look)} />
        ) : (
          <canvas ref={canvas} className={styles.canvas()} />
        )}
      </div>
      {children}
    </div>
  );
}
