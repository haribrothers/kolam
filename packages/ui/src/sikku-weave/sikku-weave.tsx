"use client";

import { useRef } from "react";
import { clamp, useBackground } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { sikkuWeavePresets } from "./presets";
import { type SikkuWeaveLook, type SikkuWeaveProps, sikkuWeaveStyles } from "./styles";

/**
 * A sikku kolam behind its content: one line that passes round every dot and closes on itself, drawn
 * on a 2D canvas in theme colours. Each `seed` is a design of its own and always the same one. Behind
 * content marked `data-quiet` it is softened, so text there stays readable. It stops off screen and in
 * a hidden tab; with reduced motion it shows a finished design, still.
 */
export function SikkuWeave(props: SikkuWeaveProps) {
  const {
    columns = 14,
    rows = 8,
    grid = "square",
    symmetry = "mirror",
    loops = 1,
    curve = 0,
    seed = 108,
    lineColor = "foreground",
    lineColor2 = "chart-4",
    lineWidth = 1.5,
    strength = 1,
    loopColors = false,
    dots = true,
    dotColor = "foreground",
    dotSize = 2.5,
    mode = "draw",
    speed = 0.8,
    tail = 10,
    hold = 8,
    breathing = false,
    pointerGlow = true,
    pointerRadius = 2,
    clickRedraw = true,
    drawIn = true,

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, sikkuWeavePresets);
  const own = useRef<HTMLDivElement | null>(null);

  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = sikkuWeaveStyles();
  const look: SikkuWeaveLook = {
    columns: clamp(columns, 3, 32),
    rows: clamp(rows, 3, 20),
    grid,
    symmetry,
    loops: clamp(loops, 1, 6),
    curve: clamp(curve, 0, 1),
    seed: clamp(seed, 1, 9999),
    lineColor,
    lineColor2,
    lineWidth: clamp(lineWidth, 0.5, 6),
    strength: clamp(strength, 0, 2),
    loopColors,
    dots,
    dotColor,
    dotSize: clamp(dotSize, 1, 8),
    mode,
    speed: clamp(speed, 0.1, 3),
    tail: clamp(tail, 1, 40),
    hold: clamp(hold, 1, 30),
    breathing,
    pointerGlow,
    pointerRadius: clamp(pointerRadius, 0.5, 6),
    clickRedraw,
    drawIn,
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas } = useBackground(
    own,
    () => import("./sikku-weave.engine").then((engine) => engine.createSikkuWeave),
    { settings: look, quiet, running: onScreen, still },
  );

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="sikku-weave"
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
