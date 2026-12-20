"use client";

import { type CSSProperties, type RefObject, useRef, useState } from "react";
import { type QuietProps, useBackground, useQuietMask } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { dawnRaysHomes, dawnRaysPresets } from "./presets";
import {
  type DawnRaysKind,
  type DawnRaysLook,
  type DawnRaysProps,
  dawnRaysDefaults,
  dawnRaysKind,
  dawnRaysStyles,
} from "./styles";

/** Each drawing, fetched when it is first shown. */
const engines = {
  rays: () => import("./dawn-rays.engine").then((engine) => engine.createDawnRays),
  pillar: () => import("./dawn-rays-pillar.engine").then((engine) => engine.createPillar),
};

/** The colours in use, as CSS values. */
const inUse = ({ origin, color, color2, color3, colors }: DawnRaysLook) =>
  (origin === "pillar"
    ? [color, colors > 1 ? color2 : color]
    : [color, color2, color3].slice(0, Math.min(3, Math.max(1, colors)))
  ).map(tokenColor);

/**
 * Where each origin's light comes from in the still version, as the shader has it: the source and
 * the bloom, in box heights from the middle of the top edge or from the start corner, the fan's
 * direction (0 is straight down) and how far the light travels before it enters the box.
 */
const sources: Record<
  Exclude<DawnRaysLook["origin"], "pillar">,
  { from: "0%" | "50%"; x: number; y: number; aim: number; entry: number; glow: [number, number] }
> = {
  top: { from: "50%", x: 0, y: -0.42, aim: 0, entry: 0.42, glow: [0, -0.04] },
  corner: { from: "0%", x: -0.12, y: -0.18, aim: 54, entry: 0.2, glow: [0.02, 0] },
  side: { from: "0%", x: -2.4, y: -1.1, aim: 64, entry: 2.66, glow: [0, 0.15] },
  horizon: { from: "50%", x: 0, y: 1.25, aim: 180, entry: 0.25, glow: [0, 1.02] },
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
  if (look.origin === "pillar") {
    // One leaning column, from the top colour to the bottom one, with a soft glow round it.
    const lean = 90 - look.angle;
    const half = look.pillarWidth * 50;
    return [
      {
        backgroundImage: `linear-gradient(${tokenColor(look.color)}, ${tokenColor(look.colors > 1 ? look.color2 : look.color)})`,
        maskImage: `linear-gradient(${lean}deg, transparent ${50 - half * 2}%, color-mix(in srgb, black 35%, transparent) ${50 - half}%, black 50%, color-mix(in srgb, black 35%, transparent) ${50 + half}%, transparent ${50 + half * 2}%)`,
      },
    ];
  }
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
      const half = Math.min(0.72, width * 1.7);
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

interface DrawingProps {
  box: RefObject<HTMLDivElement | null>;
  kind: DawnRaysKind;
  look: DawnRaysLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
}

/** The layer one kind of light draws on. Each gets a canvas of its own. */
function RaysDrawing({ box, kind, look, quiet, onScreen, still, paused }: DrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = dawnRaysStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const { canvas, failed } = useBackground(box, engines[kind], {
    settings: look,
    quiet,
    running: onScreen && !(paused && ran),
    still: still || (paused && !ran),
  });
  // The shader softens its own light; the still version needs the mask.
  useQuietMask(box, layer, inUse(look), quiet, { on: failed });
  return (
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
  );
}

/**
 * Shafts of light falling into the box behind its content, drawn with WebGL2 in theme colours, or
 * one leaning pillar of twisting, white-hot strands. Fine dust can drift in the rays. Behind content
 * marked `data-quiet` the light is softened, so text there stays readable. It stops off screen and
 * in a hidden tab; with reduced motion it holds one still frame. Without WebGL2 it shows a still
 * CSS version.
 */
export function DawnRays(props: DawnRaysProps) {
  const asked: Omit<DawnRaysProps, "preset"> = withPreset<DawnRaysProps>(props, dawnRaysPresets);
  const kind = dawnRaysKind(asked);
  // The pillar starts from the preset made for it; the rays keep today's defaults.
  const {
    paused = false,
    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = kind === "pillar"
    ? withPreset<DawnRaysProps>({ ...asked, preset: dawnRaysHomes.pillar }, dawnRaysPresets)
    : asked;
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = dawnRaysStyles();
  // Each setting left out takes its default.
  const look = { ...dawnRaysDefaults };
  const others: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(rest))
    if (!(name in look)) others[name] = value;
    else if (value !== undefined) Object.assign(look, { [name]: value });
  look.rayCount = Math.min(40, Math.max(1, Math.round(look.rayCount)));

  return (
    <div
      {...others}
      ref={shareRef(own, ref)}
      data-slot="dawn-rays"
      data-origin={look.origin}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={styles.root({ className })}
    >
      <RaysDrawing
        key={kind}
        box={own}
        kind={kind}
        look={look}
        quiet={{ quietZone, quietPadding, quietFeather, quietShape }}
        onScreen={onScreen}
        still={still}
        paused={paused}
      />
      {children}
    </div>
  );
}
