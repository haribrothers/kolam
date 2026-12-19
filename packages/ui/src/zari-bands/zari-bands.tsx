"use client";

import { useRef, useState } from "react";
import { clamp, useBackground, useQuietMask } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { zariBandsPresets } from "./presets";
import {
  type ZariBandsLook,
  type ZariBandsProps,
  zariBandsColors,
  zariBandsStill,
  zariBandsStyles,
} from "./styles";

/**
 * Wide glossy bands behind their content, side by side like strips of zari cloth, drawn with
 * WebGL2 in theme colours. Each ripples at its own pace, so the light slides along it, and the
 * pointer draws the light after it. Behind content marked `data-quiet` they are softened, so text
 * there stays readable. They stop off screen and in a hidden tab; with reduced motion they hold one
 * still frame, and without WebGL2 a still CSS version shows.
 */
export function ZariBands(props: ZariBandsProps) {
  const {
    bandWidth = 120,
    angle = 30,
    gap = 0,
    turn = 0,
    rippleLength = 220,
    rippleDepth = 1,
    seed = 0,
    sheen = 1.4,
    crispness = 0.6,
    backLight = 0.3,
    glow = 0.5,
    grain = 0.2,
    color = "foreground",
    color2 = "accent",
    ground = "transparent",
    opacity = 1,
    speed = 1,
    paused = false,
    followPointer = true,
    pointerPull = 1,
    edgeFade = 0,
    entrance = true,
    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    style,
    children,
    ref,
    ...rest
  } = withPreset<ZariBandsProps>(props, zariBandsPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const styles = zariBandsStyles();
  const look: ZariBandsLook = {
    bandWidth: clamp(bandWidth, 24, 400),
    angle: clamp(angle, 0, 180),
    gap: clamp(gap, 0, 40),
    turn: clamp(turn, 0, 1),
    rippleLength: clamp(rippleLength, 40, 800),
    rippleDepth: clamp(rippleDepth, 0, 3),
    seed,
    sheen: clamp(sheen, 0, 4),
    crispness: clamp(crispness, 0, 1),
    backLight: clamp(backLight, 0, 1),
    glow: clamp(glow, 0, 2),
    grain: clamp(grain, 0, 1),
    color,
    color2,
    ground,
    opacity: clamp(opacity, 0, 1),
    speed: clamp(speed, 0, 3),
    followPointer,
    pointerPull: clamp(pointerPull, 0, 2),
    edgeFade: clamp(edgeFade, 0, 1),
    entrance,
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas, failed } = useBackground(
    own,
    () => import("./zari-bands.engine").then((engine) => engine.createZariBands),
    {
      settings: look,
      quiet,
      running: onScreen && !(paused && ran),
      still: still || (paused && !ran),
    },
  );
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(own, layer, zariBandsColors(look), quiet, { on: failed });

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="zari-bands"
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={styles.root({ className })}
      style={ground === "transparent" ? style : { backgroundColor: tokenColor(ground), ...style }}
    >
      <div ref={layer} aria-hidden="true" className={styles.layer()}>
        {failed ? (
          <div data-fallback="" className={styles.fallback()}>
            <div
              className={styles.cloth()}
              style={{ transform: `translate(-50%, -50%) rotate(${-look.angle}deg)` }}
            >
              {Array.from({ length: Math.ceil(2400 / (look.bandWidth + look.gap)) }, (_, index) => (
                <div key={index} className={styles.band()} style={zariBandsStill(look, index)} />
              ))}
            </div>
          </div>
        ) : (
          <canvas ref={canvas} className={styles.canvas()} />
        )}
      </div>
      {children}
    </div>
  );
}
