"use client";

import { useRef } from "react";
import { clamp, useBackground } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { starKolamPresets } from "./presets";
import { type StarKolamLook, type StarKolamProps, starKolamStyles } from "./styles";

/**
 * A sky of stars behind its content that twinkle gently. Every `figureEvery` seconds a group of them
 * joins into a small kolam that fades again. Behind content marked `data-quiet` it is softened, so
 * text there stays readable. It stops off screen and in a hidden tab; with reduced motion the stars
 * hold still with one kolam joined.
 */
export function StarKolam(props: StarKolamProps) {
  const {
    stars = 160,
    starSize = 1.7,
    twinkle = 0.6,
    figureEvery = 6,
    figureSize = 170,
    seed = 27,
    starColor = "foreground",
    color = "accent",
    strength = 0.9,

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, starKolamPresets);
  const own = useRef<HTMLDivElement | null>(null);

  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = starKolamStyles();
  const look: StarKolamLook = {
    stars: clamp(stars, 40, 400),
    starSize: clamp(starSize, 0.5, 3),
    twinkle: clamp(twinkle, 0, 1),
    figureEvery: clamp(figureEvery, 3, 20),
    figureSize: clamp(figureSize, 60, 320),
    seed: clamp(seed, 1, 999),
    starColor,
    color,
    strength: clamp(strength, 0, 1),
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas } = useBackground(
    own,
    () => import("./star-kolam.engine").then((engine) => engine.createStarKolam),
    { settings: look, quiet, running: onScreen, still },
  );

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="star-kolam"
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
