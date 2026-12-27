"use client";

import { useRef } from "react";
import { clamp, useBackground } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { athangudiTilesPresets } from "./presets";
import { type AthangudiTilesLook, type AthangudiTilesProps, athangudiTilesStyles } from "./styles";

/**
 * A floor of patterned tiles behind its content, laid one at a time from a corner until it is
 * complete. The laying plays once: later visits to the page in the same session show the floor
 * finished, unless `once` is false. Behind content marked `data-quiet` it is softened, so text there
 * stays readable. It stops off screen and in a hidden tab; with reduced motion the finished floor
 * shows.
 */
export function AthangudiTiles(props: AthangudiTilesProps) {
  const {
    pattern = "rosette",
    size = 104,
    grout = 2,
    corner = "start",
    color = "accent",
    color2 = "chart-4",
    color3 = "chart-2",
    strength = 0.85,
    speed = 1,
    once = true,
    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, athangudiTilesPresets);
  const own = useRef<HTMLDivElement | null>(null);

  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = athangudiTilesStyles();
  const look: AthangudiTilesLook = {
    pattern,
    size: clamp(size, 40, 220),
    grout: clamp(grout, 0, 8),
    corner,
    color,
    color2,
    color3,
    strength: clamp(strength, 0, 1),
    speed: clamp(speed, 0.2, 3),
    once,
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas } = useBackground(
    own,
    () => import("./athangudi-tiles.engine").then((engine) => engine.createAthangudiTiles),
    { settings: look, quiet, running: onScreen, still },
  );

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="athangudi-tiles"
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
