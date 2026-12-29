import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const glowOrbStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
    fallback: "absolute inset-0 [container-type:size]",
  },
});

/** `style` picks the look here, so the box takes its inline styles from a class instead. */
export interface GlowOrbProps extends Omit<ComponentProps<"div">, "style" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "marigold-cloud"
   */
  preset?:
    | "marigold-cloud"
    | "neelam-drop"
    | "gold-bangle"
    | "eclipse"
    | "storm-lamp"
    | "star-dust"
    | "silk-thread"
    | "peacock-thread"
    | "temple-lamps"
    | "bronze-bell";
  /**
   * A drop that holds a cloud, one ring of light, a dark ball of dust with a crackling rim, a ribbon of light in clear glass, or thin rings lit one after another.
   * @default "soft"
   */
  style?: "soft" | "halo" | "glass" | "filaments" | "rings";
  /**
   * What the assistant is doing. It eases from one to the next.
   * @default "idle"
   */
  state?: "idle" | "listening" | "thinking" | "speaking";
  /**
   * How loud the voice is while it listens or speaks, 0 to 1. Left out, it follows a rhythm of its own.
   * @default 0
   */
  level?: number;
  /**
   * How strongly it answers `level`.
   * @default 1
   */
  sensitivity?: number;
  /**
   * How finely it is drawn. It comes down by itself where the graphics card can't keep up.
   * @default "medium"
   */
  quality?: "medium" | "low" | "high";
  /**
   * How much of the box's shorter side it fills.
   * @default 0.8
   */
  size?: number;
  /**
   * How far the cloud inside moves.
   * @default 1
   */
  currents?: number;
  /**
   * How far the ring's light spreads inward.
   * @default 0.5
   */
  bleed?: number;
  /**
   * How much the ring bends as it breathes.
   * @default 0.4
   */
  wobble?: number;
  /**
   * How many threads of light are braided round the rim.
   * @default 4
   */
  rimThreads?: number;
  /**
   * How rough the threads are.
   * @default 0.5
   */
  crackle?: number;
  /**
   * How many specks are in the ball.
   * @default 6000
   */
  dustCount?: number;
  /**
   * The shape of a speck.
   * @default "square"
   */
  dustShape?: "square" | "round";
  /**
   * How high the dust is piled.
   * @default 0.5
   */
  fill?: number;
  /**
   * How many ribbons there are, up to 5, or how many rings.
   * @default 3
   */
  count?: number;
  /**
   * How high the ribbon arches.
   * @default 1
   */
  height?: number;
  /**
   * How many times the ribbon bends on its way across.
   * @default 0.5
   */
  waviness?: number;
  /**
   * How thick the lines of light are.
   * @default 0.5
   */
  thickness?: number;
  /**
   * How far apart the ribbons are.
   * @default 0.5
   */
  spread?: number;
  /**
   * How long the points at the ends are.
   * @default 0.5
   */
  taper?: number;
  /**
   * How large the ribbon is in the ball.
   * @default 1
   */
  scale?: number;
  /**
   * The ribbon is inside a ball of clear glass.
   * @default true
   */
  glass?: boolean;
  /**
   * How large the glass ball is.
   * @default 1
   */
  glassSize?: number;
  /**
   * How large the innermost ring is.
   * @default 0.5
   */
  radius?: number;
  /**
   * How far apart the rings are.
   * @default 0.5
   */
  spacing?: number;
  /**
   * How far the rings are turned, in degrees.
   * @default 0
   */
  rotation?: number;
  /**
   * How far the rings lie back, in degrees.
   * @default 0
   */
  tilt?: number;
  /**
   * How far the ring tips up or down, in degrees.
   * @default 0
   */
  tiltX?: number;
  /**
   * How far the ring turns to a side, in degrees.
   * @default 0
   */
  tiltY?: number;
  /**
   * How much nearer the front of the dust is than the back.
   * @default 0.5
   */
  depth?: number;
  /**
   * Its main colour: a theme colour, or any CSS colour. The soft orb's deep colour.
   * @default "accent"
   */
  color?: ColorToken | CssColor;
  /**
   * The second colour. The soft orb's sky.
   * @default "chart-4"
   */
  color2?: ColorToken | CssColor;
  /**
   * The third colour. The soft orb's bright wave.
   * @default "chart-5"
   */
  color3?: ColorToken | CssColor;
  /**
   * Turns every colour round the colour wheel, in degrees.
   * @default 0
   */
  hueShift?: number;
  /**
   * How strong the colours are. At 0 it is grey.
   * @default 1
   */
  saturation?: number;
  /**
   * How bright it is.
   * @default 1
   */
  brightness?: number;
  /**
   * How far light spills from the bright parts.
   * @default 0.3
   */
  glow?: number;
  /**
   * A fine grain over it.
   * @default 0.2
   */
  grain?: number;
  /**
   * How bright the light that orbits the ring is.
   * @default 0.8
   */
  highlight?: number;
  /**
   * How long the tail of that light is.
   * @default 0.5
   */
  trail?: number;
  /**
   * The ring stays as bright as it is under the pointer.
   * @default false
   */
  alwaysLit?: boolean;
  /**
   * How far the rim's glow licks outward.
   * @default 0.5
   */
  flares?: number;
  /**
   * How many sparks leave the rim.
   * @default 0.4
   */
  sparks?: number;
  /**
   * How thick the mist in the dust is.
   * @default 0.3
   */
  haze?: number;
  /**
   * How much the glass bends the light at its rim.
   * @default 0.5
   */
  refraction?: number;
  /**
   * How brightly the rim of the glass is lit.
   * @default 0.5
   */
  rim?: number;
  /**
   * How far the colours part at the edges of the light.
   * @default 0.5
   */
  fringe?: number;
  /**
   * How solid it is.
   * @default 1
   */
  opacity?: number;
  /**
   * How fast it moves. 0 stops it.
   * @default 1
   */
  speed?: number;
  /**
   * How lively the ribbon is.
   * @default 0.5
   */
  energy?: number;
  /**
   * How the dust moves.
   * @default "rise"
   */
  dustMotion?: "rise" | "fall" | "drift" | "orbit";
  /**
   * How fast the dust moves.
   * @default 1
   */
  dustSpeed?: number;
  /**
   * How far the dust sways from side to side.
   * @default 0.5
   */
  sway?: number;
  /**
   * How much the specks glimmer.
   * @default 0.5
   */
  twinkle?: number;
  /**
   * The rings light up in turn, run outward, or swell together.
   * @default "pulse"
   */
  motion?: "pulse" | "ripple" | "breathe";
  /**
   * How far a ring drifts outward as it glows.
   * @default 0.5
   */
  expansion?: number;
  /**
   * How fast the rings turn. Below 0 they turn the other way.
   * @default 0
   */
  spin?: number;
  /**
   * It answers the pointer.
   * @default true
   */
  followPointer?: boolean;
  /**
   * How strongly it answers the pointer.
   * @default 1
   */
  pointerPull?: number;
  /**
   * The light on the ring swings to the pointer.
   * @default true
   */
  turnOnHover?: boolean;
  /**
   * How much the rings near the pointer swell.
   * @default 0.5
   */
  swell?: number;
  /**
   * How much the rings near the pointer brighten.
   * @default 0.5
   */
  pointerLight?: number;
  /**
   * How far the rings shift in depth with the pointer.
   * @default 0.5
   */
  parallax?: number;
  /**
   * A click or a tap sends a movement through it.
   * @default true
   */
  clickEffect?: boolean;
  /**
   * It comes in when it first shows, rather than being there.
   * @default true
   */
  entrance?: boolean;
  /**
   * Holds it where it is.
   * @default false
   */
  paused?: boolean;
  /** How far the orb is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the orb takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything a drawing is told, with every prop filled in. */
export type GlowOrbLook = Required<
  Omit<
    GlowOrbProps,
    | Exclude<keyof ComponentProps<"div">, "style" | "color">
    | "preset"
    | "paused"
    | "quietZone"
    | "quietPadding"
    | "quietFeather"
    | "quietShape"
  >
>;

/** What each prop is when neither it nor the preset sets it. */
export const glowOrbDefaults: GlowOrbLook = {
  style: "soft",
  state: "idle",
  level: 0,
  sensitivity: 1,
  quality: "medium",
  size: 0.8,
  currents: 1,
  bleed: 0.5,
  wobble: 0.4,
  rimThreads: 4,
  crackle: 0.5,
  dustCount: 6000,
  dustShape: "square",
  fill: 0.5,
  count: 3,
  height: 1,
  waviness: 0.5,
  thickness: 0.5,
  spread: 0.5,
  taper: 0.5,
  scale: 1,
  glass: true,
  glassSize: 1,
  radius: 0.5,
  spacing: 0.5,
  rotation: 0,
  tilt: 0,
  tiltX: 0,
  tiltY: 0,
  depth: 0.5,
  color: "accent",
  color2: "chart-4",
  color3: "chart-5",
  hueShift: 0,
  saturation: 1,
  brightness: 1,
  glow: 0.3,
  grain: 0.2,
  highlight: 0.8,
  trail: 0.5,
  alwaysLit: false,
  flares: 0.5,
  sparks: 0.4,
  haze: 0.3,
  refraction: 0.5,
  rim: 0.5,
  fringe: 0.5,
  opacity: 1,
  speed: 1,
  energy: 0.5,
  dustMotion: "rise",
  dustSpeed: 1,
  sway: 0.5,
  twinkle: 0.5,
  motion: "pulse",
  expansion: 0.5,
  spin: 0,
  followPointer: true,
  pointerPull: 1,
  turnOnHover: true,
  swell: 0.5,
  pointerLight: 0.5,
  parallax: 0.5,
  clickEffect: true,
  entrance: true,
};

/** The colours in use, as CSS values. */
export const glowOrbColors = (look: GlowOrbLook): string[] =>
  [look.color, look.color2, look.color3].filter((color) => color !== "transparent").map(tokenColor);

/** A still version of each style in its own colours and state, as CSS gradients, without WebGL2. */
export const glowOrbStill = (look: GlowOrbLook): CSSProperties => {
  const [a = "", b = a, c = b] = glowOrbColors(look);
  const ink = (color: string, share: number) =>
    `color-mix(in oklab, ${color} ${share}%, transparent)`;
  const pale = (color: string) => `color-mix(in oklab, ${color} 30%, white)`;
  // Each state keeps a shape of its own: round, a little larger, half lit, or wide.
  const size = look.size * 50 * (look.state === "listening" ? 1.06 : 1);
  const [wide, tall] = look.state === "speaking" ? [size * 1.1, size * 0.9] : [size, size];
  const round = (share: number, place = "50% 50%") =>
    `radial-gradient(${wide * share}cqmin ${tall * share}cqmin at ${place}`;
  /** A thin ring of light, its radius a share of the orb's. */
  const ring = (color: string, at: number, inside = 10) =>
    `${round(at)}, transparent ${100 - inside}%, ${ink(color, 35)} 96%, ${color} 99%, transparent)`;
  const pictures: Record<GlowOrbLook["style"], readonly string[]> = {
    soft: [
      `${round(1)}, transparent 98%, var(--background) 99%)`,
      `${round(0.9, `50% calc(50% + ${size * 0.95}cqmin)`)}, color-mix(in oklab, ${a} 22%, black) 60%, ${a} 84%, ${pale(c)} 94%, transparent)`,
      `${round(1)}, ${pale(b)}, ${b})`,
    ],
    halo: [ring(a, 1, 22), ring(b, 1.01, 4)],
    glass: [
      ring(pale(a), 0.86, 4),
      ring(a, 0.9, 14),
      `${round(0.8, `50% calc(50% + ${size * 0.62}cqmin)`)}, ${ink(c, 60)}, transparent 70%)`,
    ],
    filaments: [
      `${round(0.85)}, ${pale(a)}, transparent 70%) 50% 50% / 100% 0.6cqmin no-repeat`,
      `radial-gradient(${size * 0.42}cqmin ${size * 0.22}cqmin at calc(50% - ${size * 0.4}cqmin) calc(50% - ${size * 0.1}cqmin), ${ink(a, 80)}, transparent)`,
      `radial-gradient(${size * 0.42}cqmin ${size * 0.22}cqmin at calc(50% + ${size * 0.4}cqmin) calc(50% + ${size * 0.1}cqmin), ${ink(b, 80)}, transparent)`,
      ...(look.glass ? [ring(ink(b, 60), 1.06, 8)] : []),
    ],
    rings: [ring(a, 0.83, 5), ring(b, 1.08, 4), ring(c, 1.33, 3)],
  };
  // The rings are brightest at their sides and gone at the top and the foot.
  const sides = "linear-gradient(90deg, black 20%, transparent 50%, black 80%)";
  const turning =
    "conic-gradient(from 40deg, black, color-mix(in srgb, black 25%, transparent) 70%, black)";
  return {
    opacity: look.opacity,
    background: pictures[look.style].join(", "),
    ...(look.style === "rings"
      ? { maskImage: sides }
      : look.state === "thinking"
        ? { maskImage: turning }
        : {}),
  };
};
