"use client";

import { useRef } from "react";
import { clamp, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { emberFieldPresets } from "./presets";
import {
  type EmberFieldLook,
  type EmberFieldProps,
  emberFieldColors,
  emberFieldStill,
  emberFieldStyles,
} from "./styles";

/**
 * Glowing colour that drifts behind its content like a bed of embers, drawn with WebGL2 in theme
 * colours. Behind content marked `data-quiet` it is softened, so text there stays readable. It stops
 * off screen and in a hidden tab; with reduced motion it holds one still frame. Without WebGL2 it
 * shows a still CSS version.
 */
export function EmberField(props: EmberFieldProps) {
  const {
    style = "currents",
    scale = 1,
    contrast = 0.5,
    sparks = 0.4,
    finish = "none",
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
  } = withPreset(props, emberFieldPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = emberFieldStyles();
  const look: EmberFieldLook = {
    style,
    scale: clamp(scale, 0.4, 3),
    contrast: clamp(contrast, 0, 1),
    sparks: clamp(sparks, 0, 1),
    finish,
    color,
    color2,
    color3,
    strength: clamp(strength, 0, 1),
    speed: clamp(speed, 0, 3),
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas, failed } = useBackground(
    own,
    () => import("./ember-field.engine").then((engine) => engine.createEmberField),
    { settings: look, quiet, running: onScreen, still },
  );
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(own, layer, emberFieldColors(look), quiet, { on: failed });

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="ember-field"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
    >
      <div ref={layer} aria-hidden="true" className={styles.layer()}>
        {failed ? (
          <div data-fallback="" className={styles.fallback()} style={emberFieldStill(look)} />
        ) : (
          <canvas ref={canvas} className={styles.canvas()} />
        )}
      </div>
      {children}
    </div>
  );
}
