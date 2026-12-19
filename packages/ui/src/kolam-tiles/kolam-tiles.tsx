"use client";

import { useRef } from "react";
import { clamp, useBackground } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { kolamTilesPresets } from "./presets";
import { type KolamTilesLook, type KolamTilesProps, kolamTilesStyles } from "./styles";

/**
 * A floor of kolam tiles behind its content, drawn on a 2D canvas in theme colours. Every few seconds
 * a wave crosses it and the tiles it passes draw themselves again. Behind content marked `data-quiet`
 * it is softened, so text there stays readable. It stops off screen and in a hidden tab; with reduced
 * motion it shows the finished floor, still.
 */
export function KolamTiles(props: KolamTilesProps) {
  const {
    tileSize = 76,
    gap = 6,
    tileEdge = false,
    tileFill = "none",
    motif = "mixed",
    variety = "random",
    rotation = "random",
    seed = 108,
    lineColor = "foreground",
    lineColor2 = "accent",
    colorUse = "front",
    lineWidth = 1.25,
    strength = 0.8,
    dots = true,
    dotSize = 1.75,
    wave = "diagonal",
    speed = 0.7,
    waveWidth = 3,
    redraw = "draw",
    hold = 5,
    breathing = false,
    hoverDraw = true,
    clickRipple = true,
    pointerRadius = 0.75,
    drawIn = true,

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, kolamTilesPresets);
  const own = useRef<HTMLDivElement | null>(null);

  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = kolamTilesStyles();
  const look: KolamTilesLook = {
    tileSize: clamp(tileSize, 28, 160),
    gap: clamp(gap, 0, 24),
    tileEdge,
    tileFill,
    motif,
    variety,
    rotation,
    seed: clamp(seed, 1, 9999),
    lineColor,
    lineColor2,
    colorUse,
    lineWidth: clamp(lineWidth, 0.5, 4),
    strength: clamp(strength, 0, 2),
    dots,
    dotSize: clamp(dotSize, 0.5, 5),
    wave,
    speed: clamp(speed, 0.2, 3),
    waveWidth: clamp(waveWidth, 1, 8),
    redraw,
    hold: clamp(hold, 0, 20),
    breathing,
    hoverDraw,
    clickRipple,
    pointerRadius: clamp(pointerRadius, 0, 4),
    drawIn,
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas } = useBackground(
    own,
    () => import("./kolam-tiles.engine").then((engine) => engine.createKolamTiles),
    { settings: look, quiet, running: onScreen, still },
  );

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="kolam-tiles"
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
