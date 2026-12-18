"use client";

import { type CSSProperties, useRef } from "react";
import { useBackground, useQuietMask } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { dawnRaysPresets } from "./presets";
import { type DawnRaysLook, type DawnRaysProps, dawnRaysStyles } from "./styles";

/** The colours in use, as CSS values. */
const inUse = ({ color, color2, color3, colors }: DawnRaysLook) =>
  [color, color2, color3].slice(0, Math.min(3, Math.max(1, colors))).map(tokenColor);

/**
 * Where each origin's light comes from in the still version, as the shader has it: the source and
 * the bloom, in box heights from the middle of the top edge or from the start corner, the fan's
 * direction (0 is straight down) and how far the light travels before it enters the box.
 */
const sources: Record<
  DawnRaysLook["origin"],
  { from: "0%" | "50%"; x: number; y: number; aim: number; entry: number; glow: [number, number] }
> = {
  top: { from: "50%", x: 0, y: -0.42, aim: 0, entry: 0.42, glow: [0, -0.04] },
  corner: { from: "0%", x: -0.12, y: -0.18, aim: 54, entry: 0.2, glow: [0.02, 0] },
  side: { from: "0%", x: -2.4, y: -1.1, aim: 64, entry: 2.66, glow: [0, 0.15] },
  horizon: { from: "50%", x: 0, y: 1.25, aim: 180, entry: 0.25, glow: [0, 1.02] },
  pillar: { from: "50%", x: 0, y: -3.2, aim: 0, entry: 3.2, glow: [0, -0.05] },
};

/** A share from 0 to 1 that is the same for a ray on every render. */
const scatter = (ray: number, salt: number) => {
  const wave = Math.sin((ray + salt) * 127.1) * 43758.5453;
  return wave - Math.floor(wave);
};

/**
 * The light as CSS gradients, for a browser without WebGL2: the same source, fan, rays and
 * colours, held still. Every other ray is on a layer of its own, so neighbours can overlap.
 */
function stillLight(look: DawnRaysLook): CSSProperties[] {
  const colors = inUse(look);
  const { from, x, y, aim, entry, glow } = sources[look.origin];
  const at = (dx: number, dy: number) => `calc(${from} + ${dx * 100}cqh) ${dy * 100}cqh`;
  const shade = (color: string | undefined, alpha: number) =>
    `color-mix(in oklab, ${color} ${(100 * (1 - Math.exp(-1.5 * alpha * look.strength))).toFixed(1)}%, transparent)`;
  const cell = look.spread / look.rayCount;
  const middle = 180 - aim - look.tilt;
  const fan = (side: number) => {
    const stops: string[] = [];
    // A conic gradient turns clockwise, so the rays go in from the last to the first.
    for (let ray = look.rayCount - 1 - side; ray >= 0; ray -= 2) {
      const color = colors[ray % colors.length];
      const centre = ray + 0.5 + (scatter(ray, 1.7) - 0.5) * 0.55;
      const width = (0.16 + 0.26 * scatter(ray, 9.2)) * look.rayWidth;
      const half = Math.min(0.72, width * (look.origin === "pillar" ? 2.4 : 1.7));
      const across = Math.abs((centre / look.rayCount) * 2 - 1);
      const peak = (0.45 + 0.55 * scatter(ray, 4.4)) * (1 - 0.6 * across ** 4);
      for (const [step, share] of [
        [-1, 0],
        [-0.5, 0.35],
        [-0.2, 0.88],
        [0, 1],
        [0.2, 0.88],
        [0.5, 0.35],
        [1, 0],
      ] as const) {
        const angle = (look.rayCount - centre + step * half) * cell;
        stops.push(`${shade(color, peak * share)} ${angle.toFixed(2)}deg`);
      }
    }
    return `conic-gradient(from ${middle - look.spread / 2}deg at ${at(x, y)}, ${stops.join(", ")}, transparent ${look.spread + cell}deg)`;
  };
  const thin = [0, 0.25, 0.5, 0.75, 1]
    .map((step) => {
      const left = Math.exp(-look.fade * 2.8 * step * look.length) * (1 - step ** 2);
      return `color-mix(in srgb, black ${(left * 100).toFixed(1)}%, transparent) ${((entry + step * look.length) * 100).toFixed(1)}cqh`;
    })
    .join(", ");
  const bloom = Math.sqrt(0.06 + 0.16 * look.glow) * 200;
  return [
    ...[0, 1]
      .filter((side) => side < look.rayCount)
      .map((side) => ({
        backgroundImage: fan(side),
        maskImage: `radial-gradient(circle at ${at(x, y)}, black 0, ${thin})`,
      })),
    {
      backgroundImage: `radial-gradient(circle ${bloom}cqh at ${at(...glow)}, ${shade(colors[0], look.glow * 0.8)}, ${shade(colors[0], look.glow * 0.25)} 45%, transparent)`,
    },
  ];
}

/**
 * Shafts of light falling into the box behind its content, drawn with WebGL2 in theme colours.
 * Behind content marked `data-quiet` the light is softened, so text there stays readable. It stops
 * off screen and in a hidden tab; with reduced motion it holds one still frame. Without WebGL2 it
 * shows a still CSS version.
 */
export function DawnRays(props: DawnRaysProps) {
  const {
    origin = "top",
    spread = 64,
    length = 1.1,
    tilt = 0,
    rayCount = 9,
    rayWidth = 1,
    softness = 0.8,
    color = "accent",
    colors = 1,
    color2 = "chart-4",
    color3 = "chart-2",
    strength = 1,
    glow = 0.45,
    haze = 0.3,
    fade = 0.35,
    saturation = 1,
    speed = 0.6,
    sweep = 0.15,
    breathing = false,
    shimmer = 0,
    waver = 0,
    followPointer = true,
    pointerPull = 0.35,
    pointerShadow = false,
    clickPulse = false,
    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    fadeIn = true,
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, dawnRaysPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = dawnRaysStyles();
  const look: DawnRaysLook = {
    origin,
    spread,
    length,
    tilt,
    rayCount: Math.min(40, Math.max(1, Math.round(rayCount))),
    rayWidth,
    softness,
    color,
    colors,
    color2,
    color3,
    strength,
    glow,
    haze,
    fade,
    saturation,
    speed,
    sweep,
    breathing,
    shimmer,
    waver,
    followPointer,
    pointerPull,
    pointerShadow,
    clickPulse,
    fadeIn,
  };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };
  const { canvas, failed } = useBackground(
    own,
    () => import("./dawn-rays.engine").then((engine) => engine.createDawnRays),
    { settings: look, quiet, running: onScreen, still },
  );
  // The shader softens its own light; the still version needs the mask.
  useQuietMask(own, layer, inUse(look), quiet, { on: failed });

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="dawn-rays"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
    >
      <div ref={layer} aria-hidden="true" className={styles.layer()}>
        {failed ? (
          <div data-fallback="" className={styles.fallback()}>
            {stillLight(look).map((light, index) => (
              // The layers never reorder, so their place is their identity.
              <div key={index} className={styles.light()} style={light} />
            ))}
          </div>
        ) : (
          <canvas ref={canvas} className={styles.canvas()} />
        )}
      </div>
      {children}
    </div>
  );
}
