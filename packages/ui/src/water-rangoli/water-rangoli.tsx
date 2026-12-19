"use client";

import { useEffect, useImperativeHandle, useRef, useState } from "react";
import { clamp, useBackground, useQuietMask } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { waterRangoliPresets } from "./presets";
import {
  type WaterRangoliLook,
  type WaterRangoliProps,
  waterRangoliColors,
  waterRangoliStill,
  waterRangoliStyles,
} from "./styles";

/**
 * Rangoli powder floating on still water behind its content: a fluid solved with WebGL2 in theme
 * colours, which the pointer stirs and a click splashes. `ref.splash(point?)` splashes it from a
 * button. Behind content marked `data-quiet` it is softened, so text there stays readable. It stops
 * off screen and in a hidden tab; with reduced motion it shows the settled rangoli, still. Without
 * WebGL2 it shows a still drawing of the same rangoli.
 */
export function WaterRangoli(props: WaterRangoliProps) {
  const {
    style = "powder",
    quality = "medium",
    color1 = "accent",
    color2 = "chart-4",
    color3 = "chart-2",
    colorUse = "order",
    glow = 0.3,
    shading = 0.5,
    grain = 0.55,
    opacity = 1,
    thickness = 0.3,
    persistence = 0.9,
    swirl = 0.35,
    drift = "around",
    driftSpeed = 0.15,
    autoStir = false,
    autoStrength = 0.4,
    stir = true,
    force = 0.8,
    brushSize = 1,
    momentum = 0.5,
    clickSplash = true,
    splashSize = 1,
    addPowder = false,
    intro = "rangoli",
    seed = 108,

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, waterRangoliPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = waterRangoliStyles();
  const look: WaterRangoliLook = {
    style,
    quality,
    color1,
    color2,
    color3,
    colorUse,
    glow: clamp(glow, 0, 1),
    shading: clamp(shading, 0, 1),
    grain: clamp(grain, 0, 1),
    opacity: clamp(opacity, 0, 1),
    thickness: clamp(thickness, 0, 1),
    persistence: clamp(persistence, 0, 1),
    swirl: clamp(swirl, 0, 1),
    drift,
    driftSpeed: clamp(driftSpeed, 0, 1),
    autoStir,
    autoStrength: clamp(autoStrength, 0, 1),
    stir,
    force: clamp(force, 0, 2),
    brushSize: clamp(brushSize, 0.2, 2),
    momentum: clamp(momentum, 0, 1),
    clickSplash,
    splashSize: clamp(splashSize, 0.2, 2),
    addPowder,
    intro,
    seed: clamp(seed, 1, 999),
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas, failed, act } = useBackground(
    own,
    () => import("./water-rangoli.engine").then((engine) => engine.createWaterRangoli),
    { settings: look, quiet, running: onScreen, still },
  );
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(own, layer, waterRangoliColors(look), quiet, { on: failed });

  const [drawing, setDrawing] = useState<{
    line: string;
    dots: ArrayLike<number>;
    spacing: number;
    turn: number;
  }>();
  useEffect(() => {
    if (failed)
      import("./water-rangoli.engine").then(
        (engine) => setDrawing(engine.rangoliOf(seed, 100, 100)),
        () => {},
      );
  }, [failed, seed]);
  useImperativeHandle(ref, () =>
    Object.assign(own.current as HTMLDivElement, {
      splash: (point?: { x: number; y: number }) => act("splash", point),
    }),
  );
  const [line, dots, band] = waterRangoliColors(look);

  return (
    <div
      {...rest}
      ref={own}
      data-slot="water-rangoli"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
    >
      <div ref={layer} aria-hidden="true" className={styles.layer()}>
        {failed ? (
          <div data-fallback="" className={styles.fallback()} style={waterRangoliStill(look)}>
            {drawing ? (
              <svg
                aria-hidden="true"
                viewBox="-60 -60 120 120"
                fill="none"
                strokeLinejoin="round"
                className={styles.drawing()}
              >
                <g transform={`rotate(${drawing.turn})`} style={{ stroke: band }}>
                  <path d={drawing.line} strokeWidth={drawing.spacing * 0.5} opacity={0.35} />
                  <path
                    d={drawing.line}
                    strokeWidth={drawing.spacing * 0.15}
                    style={{ stroke: line }}
                  />
                  <path
                    d={Array.from(
                      { length: drawing.dots.length / 2 },
                      (_, i) => `M${drawing.dots[i * 2]} ${drawing.dots[i * 2 + 1]}h0`,
                    ).join("")}
                    strokeLinecap="round"
                    strokeWidth={drawing.spacing * 0.22}
                    style={{ stroke: dots }}
                  />
                </g>
              </svg>
            ) : null}
          </div>
        ) : (
          <canvas ref={canvas} className={styles.canvas()} />
        )}
      </div>
      {children}
    </div>
  );
}
