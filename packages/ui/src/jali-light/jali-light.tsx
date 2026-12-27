"use client";

import { useRef } from "react";
import { clamp, useBackground } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { jaliLightPresets } from "./presets";
import { type JaliLightLook, type JaliLightProps, jaliLightStyles } from "./styles";

/**
 * Sunlight falling through a carved screen onto the wall behind its content. The pattern leans and
 * drifts slowly, as if the sun were moving. Behind content marked `data-quiet` it is softened, so
 * text there stays readable. It stops off screen and in a hidden tab; with reduced motion the light
 * holds still.
 */
export function JaliLight(props: JaliLightProps) {
  const {
    pattern = "star",
    size = 110,
    softness = 0.4,
    slant = 0.5,
    color = "chart-4",
    shadeColor = "chart-3",
    strength = 0.7,
    speed = 1,

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, jaliLightPresets);
  const own = useRef<HTMLDivElement | null>(null);

  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = jaliLightStyles();
  const look: JaliLightLook = {
    pattern,
    size: clamp(size, 40, 220),
    softness: clamp(softness, 0, 1),
    slant: clamp(slant, 0, 1),
    color,
    shadeColor,
    strength: clamp(strength, 0, 1),
    speed: clamp(speed, 0, 3),
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas } = useBackground(
    own,
    () => import("./jali-light.engine").then((engine) => engine.createJaliLight),
    { settings: look, quiet, running: onScreen, still },
  );

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="jali-light"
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
