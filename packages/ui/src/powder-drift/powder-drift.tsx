"use client";

import { type KeyboardEvent, useRef } from "react";
import { useBackground } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { Button } from "../button";
import { powderDriftPresets } from "./presets";
import { type PowderDriftLook, type PowderDriftProps, powderDriftStyles } from "./styles";

/**
 * Specks of colour drifting like kolam powder behind their content: powder, petals, stars or beads
 * that drift, fall, rise, gather into a flower ring round the pointer or pile into a bowl. Behind
 * content marked `data-quiet` the specks are softened, so text there stays readable. It stops off
 * screen and in a hidden tab; with reduced motion it holds one settled frame. The bowl can be
 * shaken with its Shake button, or with Space while it has focus.
 */
export function PowderDrift(props: PowderDriftProps) {
  const {
    style = "powder",
    count = 420,
    size = 2,
    sizeVariety = 0.6,
    glow = 0.1,
    twinkle = 0.15,
    depth = 0.5,
    links = false,
    linkDistance = 90,
    color1 = "foreground",
    color2 = "foreground",
    color3 = "chart-4",
    colorSpread = "random",
    opacity = 0.85,
    motion = "drift",
    speed = 0.35,
    wind = 0,
    sway = 0.3,
    gravity = 1,
    bounce = 0.35,
    ringRadius = 150,
    ringPull = 0.5,
    petals = 8,
    autoMove = false,
    accumulate = false,
    pointer = "repel",
    pointerStrength = 0.8,
    pointerRadius = 130,
    clickBurst = true,
    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    intro = "sprinkle",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, powderDriftPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const settings: PowderDriftLook = {
    style,
    count,
    size,
    sizeVariety,
    glow,
    twinkle,
    depth,
    links,
    linkDistance,
    color1,
    color2,
    color3,
    colorSpread,
    opacity,
    motion,
    speed,
    wind,
    sway,
    gravity,
    bounce,
    ringRadius,
    ringPull,
    petals,
    autoMove,
    accumulate,
    pointer,
    pointerStrength,
    pointerRadius,
    clickBurst,
    intro,
  };
  const { canvas, act } = useBackground(
    own,
    () => import("./powder-drift.engine").then((engine) => engine.createPowderDrift),
    {
      settings,
      quiet: { quietZone, quietPadding, quietFeather, quietShape },
      running: onScreen,
      still,
    },
  );
  const bowl = motion === "bowl";
  const styles = powderDriftStyles({ bowl });
  const shake = () => act("shake");
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== " " || event.target !== event.currentTarget) return;
    event.preventDefault();
    shake();
  };

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="powder-drift"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
    >
      <div aria-hidden="true" className={styles.layer()}>
        <canvas ref={canvas} className={styles.canvas()} />
      </div>
      {bowl && !still ? (
        <>
          {/* biome-ignore lint/a11y/useSemanticElements: the bowl is a focusable group, not a form fieldset. */}
          <div
            role="group"
            // biome-ignore lint/a11y/noNoninteractiveTabindex: the bowl takes focus so Space can shake it.
            tabIndex={0}
            aria-label="Bead bowl"
            aria-keyshortcuts="Space"
            aria-description="Press Space to shake the bowl."
            onKeyDown={onKeyDown}
            className={styles.bowl()}
          />
          <Button variant="outline" size="sm" onClick={shake} className={styles.shake()}>
            Shake
          </Button>
        </>
      ) : null}
      {children}
    </div>
  );
}
