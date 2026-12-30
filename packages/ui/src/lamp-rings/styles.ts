import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const lampRingsStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "@container-size pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
    fallback: "absolute inset-0",
  },
});

export interface LampRingsProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "temple-lamps"
   */
  preset?:
    | "temple-lamps"
    | "wedding-bangles"
    | "tank-ripple"
    | "bell-tone"
    | "still-flame"
    | "moon-halo";
  /**
   * The rings light up one after another, flow outward without end, or glow gently together.
   * @default "pulse"
   */
  motion?: "pulse" | "ripple" | "breathe";
  /**
   * How many rings there are.
   * @default 6
   */
  count?: number;
  /**
   * How large the first ring is. At 0.35 its radius is a third of the box's height.
   * @default 0.35
   */
  radius?: number;
  /**
   * How far each ring is from the next.
   * @default 0.5
   */
  spacing?: number;
  /**
   * How thick the rings are.
   * @default 0.15
   */
  thickness?: number;
  /**
   * How soon the rings fade toward the top and the bottom. At 0 they are whole.
   * @default 0.5
   */
  taper?: number;
  /**
   * Turns the rings, in degrees.
   * @default 0
   */
  rotation?: number;
  /**
   * Lays the rings back, in degrees.
   * @default 0
   */
  tilt?: number;
  /**
   * The colour of the first ring.
   * @default "accent"
   */
  color1?: ColorToken | CssColor;
  /**
   * The colour of the rings in between.
   * @default "chart-4"
   */
  color2?: ColorToken | CssColor;
  /**
   * The colour of the last ring.
   * @default "chart-3"
   */
  color3?: ColorToken | CssColor;
  /**
   * How far the lit rings spill their light.
   * @default 0.5
   */
  glow?: number;
  /**
   * How far the edges of a ring part into colours.
   * @default 0
   */
  fringe?: number;
  /**
   * Film grain, 0 to 1.
   * @default 0.3
   */
  grain?: number;
  /**
   * How much of it shows over the ground.
   * @default 1
   */
  opacity?: number;
  /**
   * How fast it moves. 0 stops it.
   * @default 1
   */
  speed?: number;
  /**
   * pulse, breathe: how far a ring drifts outward as it glows.
   * @default 0.5
   */
  expansion?: number;
  /**
   * How fast the rings turn. Below 0 they turn the other way.
   * @default 0
   */
  spin?: number;
  /**
   * Holds it at the moment it is at.
   * @default false
   */
  paused?: boolean;
  /**
   * The rings near the pointer swell and brighten.
   * @default false
   */
  followPointer?: boolean;
  /**
   * How strongly it answers the pointer.
   * @default 1
   */
  pointerPull?: number;
  /**
   * How far the rings near the pointer thicken.
   * @default 0.5
   */
  swell?: number;
  /**
   * How far the rings near the pointer brighten.
   * @default 0.5
   */
  pointerLight?: number;
  /**
   * How far the rings shift with the pointer, the outer ones more.
   * @default 0.5
   */
  parallax?: number;
  /**
   * A click sends a bright ring outward.
   * @default true
   */
  clickEffect?: boolean;
  /**
   * The rings open one by one when it first shows, rather than being there.
   * @default true
   */
  entrance?: boolean;
  /** How far it is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the light takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything a drawing is told, with every prop filled in. */
export type LampRingsLook = Required<
  Omit<
    LampRingsProps,
    | Exclude<keyof ComponentProps<"div">, "color">
    | "preset"
    | "paused"
    | "quietZone"
    | "quietPadding"
    | "quietFeather"
    | "quietShape"
  >
>;

/** What each prop is when neither it nor the preset sets it. */
export const lampRingsDefaults: LampRingsLook = {
  motion: "pulse",
  count: 6,
  radius: 0.35,
  spacing: 0.5,
  thickness: 0.15,
  taper: 0.5,
  rotation: 0,
  tilt: 0,
  color1: "accent",
  color2: "chart-4",
  color3: "chart-3",
  glow: 0.5,
  fringe: 0,
  grain: 0.3,
  opacity: 1,
  speed: 1,
  expansion: 0.5,
  spin: 0,
  followPointer: false,
  pointerPull: 1,
  swell: 0.5,
  pointerLight: 0.5,
  parallax: 0.5,
  clickEffect: true,
  entrance: true,
};

/** The colours in use, as CSS values, from the first ring to the last. */
export const lampRingsColors = (look: LampRingsLook): string[] =>
  [look.color1, look.color2, look.color3].map(tokenColor);

/** The rings held still as CSS gradients, without WebGL2. */
export const lampRingsStill = (look: LampRingsLook): CSSProperties => {
  const [first = "", second = "", third = ""] = lampRingsColors(look);
  const gap = 2.5 + 20 * look.spacing;
  const from = 11.5 + 60 * look.radius;
  const rings = Array.from({ length: look.count }, (_, i) => {
    const share = look.count > 1 ? i / (look.count - 1) : 0;
    const hue = `color-mix(in oklab, ${share < 0.5 ? first : third}, ${second} ${Math.round(100 - Math.abs(share - 0.5) * 200)}%)`;
    const at = (more: number) => `calc(${(from + gap * i).toFixed(2)}cqh + ${more}px)`;
    const faint = `color-mix(in oklab, ${hue} ${Math.round(40 * look.glow)}%, transparent)`;
    return `radial-gradient(circle, transparent ${at(-1)}, ${hue} ${at(0)} ${at(1 + 6 * look.thickness)}, ${faint} ${at(3 + 6 * look.thickness)}, transparent ${at(30)})`;
  });
  return {
    background: rings.join(", "),
    maskImage: `conic-gradient(from ${look.rotation}deg, transparent ${60 * look.taper}deg, black 90deg, transparent ${180 - 60 * look.taper}deg ${180 + 60 * look.taper}deg, black 270deg, transparent ${360 - 60 * look.taper}deg)`,
    opacity: look.opacity,
  };
};
