"use client";

import { useRef } from "react";
import { clamp, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { fabricFlowPresets } from "./presets";
import {
  type FabricFlowLook,
  type FabricFlowProps,
  fabricFlowColors,
  fabricFlowStill,
  fabricFlowStyles,
} from "./styles";

/**
 * Cloth that slowly folds behind its content, drawn with WebGL2 in theme colours. Behind content
 * marked `data-quiet` it is softened, so text there stays readable. It stops off screen and in a
 * hidden tab; with reduced motion it holds one still frame. Without WebGL2 it shows a still CSS
 * version.
 */
export function FabricFlow(props: FabricFlowProps) {
  const {
    style = "sheen",
    scale = 1,
    angle = 25,
    depth = 1,
    shine = 0.5,
    color = "accent",
    color2 = "chart-5",
    color3 = "chart-4",
    strength = 0.9,
    speed = 1,

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, fabricFlowPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = fabricFlowStyles();
  const look: FabricFlowLook = {
    style,
    scale: clamp(scale, 0.4, 3),
    angle: clamp(angle, -90, 90),
    depth: clamp(depth, 0, 2),
    shine: clamp(shine, 0, 1),
    color,
    color2,
    color3,
    strength: clamp(strength, 0, 1),
    speed: clamp(speed, 0, 3),
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas, failed } = useBackground(
    own,
    () => import("./fabric-flow.engine").then((engine) => engine.createFabricFlow),
    { settings: look, quiet, running: onScreen, still },
  );
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(own, layer, fabricFlowColors(look), quiet, { on: failed });

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="fabric-flow"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
    >
      <div ref={layer} aria-hidden="true" className={styles.layer()}>
        {failed ? (
          <div data-fallback="" className={styles.fallback()} style={fabricFlowStill(look)} />
        ) : (
          <canvas ref={canvas} className={styles.canvas()} />
        )}
      </div>
      {children}
    </div>
  );
}
