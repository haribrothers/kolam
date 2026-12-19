"use client";

import { useRef } from "react";
import { clamp, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { lightCorridorPresets } from "./presets";
import {
  type LightCorridorLook,
  type LightCorridorProps,
  lightCorridorColors,
  lightCorridorStill,
  lightCorridorStyles,
} from "./styles";

/**
 * A corridor of light rings that recedes behind its content toward a point that leans to the
 * pointer, drawn with WebGL2 in theme colours. Behind content marked `data-quiet` it is softened, so
 * text there stays readable. It stops off screen and in a hidden tab; with reduced motion it holds
 * one still frame. Without WebGL2 it shows a still CSS version.
 */
export function LightCorridor(props: LightCorridorProps) {
  const {
    style = "corridor",
    density = 1,
    thickness = 1,
    glow = 0.5,
    lean = 0.5,
    color = "accent",
    color2 = "chart-4",
    color3 = "chart-5",
    strength = 0.85,
    speed = 1,

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, lightCorridorPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = lightCorridorStyles();
  const look: LightCorridorLook = {
    style,
    density: clamp(density, 0.3, 3),
    thickness: clamp(thickness, 0.2, 3),
    glow: clamp(glow, 0, 1),
    lean: clamp(lean, 0, 1),
    color,
    color2,
    color3,
    strength: clamp(strength, 0, 1),
    speed: clamp(speed, 0, 3),
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas, failed } = useBackground(
    own,
    () => import("./light-corridor.engine").then((engine) => engine.createLightCorridor),
    { settings: look, quiet, running: onScreen, still },
  );
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(own, layer, lightCorridorColors(look), quiet, { on: failed });

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="light-corridor"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
    >
      <div ref={layer} aria-hidden="true" className={styles.layer()}>
        {failed ? (
          <div data-fallback="" className={styles.fallback()} style={lightCorridorStill(look)} />
        ) : (
          <canvas ref={canvas} className={styles.canvas()} />
        )}
      </div>
      {children}
    </div>
  );
}
