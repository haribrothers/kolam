"use client";

import { useRef } from "react";
import { clamp, useBackground } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { interactiveGridPresets } from "./presets";
import {
  type InteractiveGridLook,
  type InteractiveGridProps,
  interactiveGridStyles,
} from "./styles";

/**
 * A grid behind its content whose cells light up under and near the pointer, and fade back over
 * `--duration-slower`. On touch, a tap lights the cell. `cell` draws squares, dots, dashes or small
 * kolam flowers; `effect` can send a ring outward instead, or turn the cells. The answer to the
 * pointer is decoration only. Behind content marked `data-quiet` it is softened, so text there stays
 * readable. It stops off screen and in a hidden tab; with reduced motion it holds still and ignores
 * the pointer.
 */
export function InteractiveGrid(props: InteractiveGridProps) {
  const {
    cell = "square",
    size = 44,
    lineWidth = 1,
    effect = "light",
    reach = 130,
    wander = true,
    color = "accent-subtle",
    edgeColor = "accent",
    lineColor = "faint-foreground",
    strength = 0.9,

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, interactiveGridPresets);
  const own = useRef<HTMLDivElement | null>(null);

  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = interactiveGridStyles();
  const look: InteractiveGridLook = {
    cell,
    size: clamp(size, 20, 120),
    lineWidth: clamp(lineWidth, 0.5, 3),
    effect,
    reach: clamp(reach, 20, 400),
    wander,
    color,
    edgeColor,
    lineColor,
    strength: clamp(strength, 0, 1),
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas } = useBackground(
    own,
    () => import("./interactive-grid.engine").then((engine) => engine.createInteractiveGrid),
    { settings: look, quiet, running: onScreen, still },
  );

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="interactive-grid"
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
