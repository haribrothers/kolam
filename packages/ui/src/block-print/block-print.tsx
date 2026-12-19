"use client";

import { useRef } from "react";
import { clamp, useBackground } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { blockPrintPresets } from "./presets";
import { type BlockPrintLook, type BlockPrintProps, blockPrintStyles } from "./styles";

/**
 * Hand-block motifs that stamp themselves in behind its content, row by row, each with a slight
 * press and uneven ink, and stay printed. The stamping plays once: later visits to the page in the
 * same session show it finished, unless `once` is false. Behind content marked `data-quiet` it is
 * softened, so text there stays readable. It stops off screen and in a hidden tab; with reduced
 * motion the finished print shows.
 */
export function BlockPrint(props: BlockPrintProps) {
  const {
    motif = "paisley",
    size = 84,
    gap = 0.3,
    wear = 0.5,
    color = "accent",
    color2 = "chart-4",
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
  } = withPreset(props, blockPrintPresets);
  const own = useRef<HTMLDivElement | null>(null);

  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = blockPrintStyles();
  const look: BlockPrintLook = {
    motif,
    size: clamp(size, 36, 180),
    gap: clamp(gap, 0, 1),
    wear: clamp(wear, 0, 1),
    color,
    color2,
    strength: clamp(strength, 0, 1),
    speed: clamp(speed, 0.2, 3),
    once,
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas } = useBackground(
    own,
    () => import("./block-print.engine").then((engine) => engine.createBlockPrint),
    { settings: look, quiet, running: onScreen, still },
  );

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="block-print"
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
