"use client";

import { useRef } from "react";
import { clamp, useBackground } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { rainRipplesPresets } from "./presets";
import { type RainRipplesLook, type RainRipplesProps, rainRipplesStyles } from "./styles";

/**
 * Raindrops that land on still water behind its content and spread rings that fade. A click drops
 * one where it lands. Behind content marked `data-quiet` they are softened, so text there stays
 * readable. They stop off screen and in a hidden tab; with reduced motion a few still rings show.
 */
export function RainRipples(props: RainRipplesProps) {
  const {
    rate = 3,
    spread = 160,
    rings = 3,
    tilt = 0.55,
    lineWidth = 2,
    color = "chart-3",
    lightColor = "chart-2",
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
  } = withPreset(props, rainRipplesPresets);
  const own = useRef<HTMLDivElement | null>(null);

  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = rainRipplesStyles();
  const look: RainRipplesLook = {
    rate: clamp(rate, 1, 10),
    spread: clamp(spread, 40, 320),
    rings: clamp(rings, 1, 6),
    tilt: clamp(tilt, 0, 0.9),
    lineWidth: clamp(lineWidth, 0.5, 4),
    color,
    lightColor,
    strength: clamp(strength, 0, 1),
    speed: clamp(speed, 0, 3),
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas } = useBackground(
    own,
    () => import("./rain-ripples.engine").then((engine) => engine.createRainRipples),
    { settings: look, quiet, running: onScreen, still },
  );

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="rain-ripples"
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
