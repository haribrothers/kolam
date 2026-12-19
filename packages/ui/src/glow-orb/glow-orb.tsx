"use client";

import { useRef } from "react";
import { clamp, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { glowOrbPresets } from "./presets";
import {
  type GlowOrbLook,
  type GlowOrbProps,
  glowOrbColors,
  glowOrbStill,
  glowOrbStyles,
} from "./styles";

/**
 * A glowing orb for an assistant or a hero, drawn with WebGL2 in theme colours. `state` eases it
 * between a slow breath, a gentle pulse, a turning swirl and a ripple that follows `level`. It is
 * hidden from screen readers, so say what the assistant is doing in text. It fills its box and works
 * from 64 px up. It stops off screen and in a hidden tab; with reduced motion it shows its state as a
 * still shape. Without WebGL2 it shows a still CSS version.
 */
export function GlowOrb(props: GlowOrbProps) {
  const {
    style = "soft",
    state = "idle",
    level = 0,
    size = 0.7,
    color = "accent",
    color2 = "chart-4",
    color3 = "chart-5",
    strength = 0.95,
    speed = 1,

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, glowOrbPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = glowOrbStyles();
  const look: GlowOrbLook = {
    style,
    state,
    level: clamp(level, 0, 1),
    size: clamp(size, 0.2, 1),
    color,
    color2,
    color3,
    strength: clamp(strength, 0, 1),
    speed: clamp(speed, 0, 3),
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas, failed } = useBackground(
    own,
    () => import("./glow-orb.engine").then((engine) => engine.createGlowOrb),
    { settings: look, quiet, running: onScreen, still },
  );
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(own, layer, glowOrbColors(look), quiet, { on: failed });

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="glow-orb"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
    >
      <div ref={layer} aria-hidden="true" className={styles.layer()}>
        {failed ? (
          <div data-fallback="" className={styles.fallback()} style={glowOrbStill(look)} />
        ) : (
          <canvas ref={canvas} className={styles.canvas()} />
        )}
      </div>
      {children}
    </div>
  );
}
