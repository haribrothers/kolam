import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

/**
 * The sky of slanted bands moves one box width, times its scale, in a cycle, which is also how far
 * apart its colours and bands repeat, so a cycle ends where it began. The colours and the bands pass
 * each other, so no two moments of a cycle look alike.
 */
export const glowKeyframes = [
  "@keyframes kolam-glow-bands{from{transform:translateX(calc(-100cqw*var(--k-scale)))}to{transform:translateX(0)}}",
  "@keyframes kolam-glow-colours{from{transform:translateX(calc(100cqw*var(--k-scale)))}to{transform:translateX(calc(-100cqw*var(--k-scale)))}}",
].join("");

/** The strongest the slanted bands get; "soft" halves it. */
export const glowStrength = { normal: 0.7, soft: 0.35 } as const;

/** How much of the colour shows between two bands: light spills into the gap. */
export const glowGap = (glow: number): number => 0.05 + glow * 0.5;

/** How the light fades with its distance from where it comes from. */
export const glowFade = [
  [0, 1],
  [0.35, 0.75],
  [0.7, 0.25],
  [1, 0],
] as const;

/** How far round the sky starts, 0 to 1, for a seed. */
export const glowStart = (seed: number): number => ((((seed - 108) * 0.618) % 1) + 1) % 1;

const moving = [
  "absolute inset-y-0 w-[calc(200cqw+100cqw*var(--k-scale))]",
  "[animation-duration:calc(var(--duration-ambient,calc(var(--duration-trace)*10))/var(--k-speed))] [animation-timing-function:linear] [animation-iteration-count:infinite]",
  "group-data-paused/glow:[animation-play-state:paused]",
  "group-data-still/glow:animate-none motion-reduce:animate-none",
];

export const dawnGlowStyles = tv({
  slots: {
    root: "group/glow relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
    fallback: "absolute inset-0",
    light: "absolute inset-0 [container-type:size]",
    bands: [...moving, "-left-[100cqw] [animation-name:kolam-glow-bands]"],
    colours: [...moving, "left-0 [animation-name:kolam-glow-colours]"],
    grain: "absolute inset-0 mix-blend-overlay",
  },
});

export interface DawnGlowProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "first-light"
   */
  preset?:
    | "first-light"
    | "kumkum-veil"
    | "temple-dusk"
    | "comet-thread"
    | "river-of-gold"
    | "monsoon-wave"
    | "morning-bands"
    | "misty-morning"
    | "evening-tide";
  /**
   * A curtain of blended light, one glowing band across the box, or slow slanted bands.
   * @default "curtain"
   */
  shape?: "curtain" | "wave" | "bands";
  /**
   * How finely it is drawn. It comes down by itself where the graphics card can't keep up.
   * @default "medium"
   */
  quality?: "medium" | "low" | "high";
  /**
   * How large everything in it is.
   * @default 1
   */
  scale?: number;
  /**
   * The edge the light comes from.
   * @default "top"
   */
  origin?: "top" | "bottom";
  /**
   * How far into the box the curtain reaches.
   * @default 0.5
   */
  height?: number;
  /**
   * How far down the box the band is.
   * @default 0.5
   */
  position?: number;
  /**
   * How far the edge or the band rises and falls.
   * @default 0.5
   */
  waveHeight?: number;
  /**
   * How slowly the lower edge fades out.
   * @default 0.5
   */
  softness?: number;
  /**
   * How many curtains hang one behind the other.
   * @default 1
   */
  layers?: number;
  /**
   * Small ripples along the band.
   * @default 0.3
   */
  ripple?: number;
  /**
   * How uneven the band is.
   * @default 0.3
   */
  detail?: number;
  /**
   * How far the band's light reaches above and below it.
   * @default 0.4
   */
  spread?: number;
  /**
   * How far the band leans, in degrees.
   * @default 0
   */
  tilt?: number;
  /**
   * How far the band's colours part from each other.
   * @default 0.2
   */
  layerOffset?: number;
  /**
   * How the slanted bands lean, in degrees: 90 is upright.
   * @default 100
   */
  angle?: number;
  /**
   * How many bands cross the box.
   * @default 3
   */
  bands?: number;
  /**
   * Its first colour: a theme colour, or any CSS colour.
   * @default "chart-2"
   */
  color1?: ColorToken | CssColor;
  /**
   * The second colour, or `transparent` for none.
   * @default "chart-3"
   */
  color2?: "transparent" | ColorToken | CssColor;
  /**
   * The third colour, or `transparent` for none.
   * @default "chart-5"
   */
  color3?: "transparent" | ColorToken | CssColor;
  /**
   * The fourth colour, or `transparent` for none.
   * @default "chart-1"
   */
  color4?: "transparent" | ColorToken | CssColor;
  /**
   * The fifth colour, or `transparent` for none.
   * @default "chart-4"
   */
  color5?: "transparent" | ColorToken | CssColor;
  /**
   * How much of the whole rainbow runs along the band.
   * @default 0
   */
  rainbow?: number;
  /**
   * How strong the slanted bands are. "soft" is half of "normal".
   * @default "normal"
   */
  intensity?: "normal" | "soft";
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
   * @default 0.15
   */
  grain?: number;
  /**
   * How far it fades out toward the edges of the box.
   * @default 0
   */
  edgeFade?: number;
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
   * How fast the colours move along the band.
   * @default 0.5
   */
  colorSpeed?: number;
  /** Where its movement is, 0 to 1, for an app that drives it, such as with the scroll position. Left out, it moves by itself. Only the curtain uses it. */
  progress?: number;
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
   * Picks the arrangement. The same seed always gives the same one.
   * @default 108
   */
  seed?: number;
  /**
   * Holds it where it is.
   * @default false
   */
  paused?: boolean;
  /** How far the light is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the light takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything a drawing is told, with every prop filled in. */
export type DawnGlowLook = Required<
  Omit<
    DawnGlowProps,
    | Exclude<keyof ComponentProps<"div">, "color">
    | "preset"
    | "paused"
    | "quietZone"
    | "quietPadding"
    | "quietFeather"
    | "quietShape"
    | "progress"
  >
> &
  Pick<DawnGlowProps, "progress">;

/** What each prop is when neither it nor the preset sets it. */
export const dawnGlowDefaults: DawnGlowLook = {
  shape: "curtain",
  quality: "medium",
  scale: 1,
  origin: "top",
  height: 0.5,
  position: 0.5,
  waveHeight: 0.5,
  softness: 0.5,
  layers: 1,
  ripple: 0.3,
  detail: 0.3,
  spread: 0.4,
  tilt: 0,
  layerOffset: 0.2,
  angle: 100,
  bands: 3,
  color1: "chart-2",
  color2: "chart-3",
  color3: "chart-5",
  color4: "chart-1",
  color5: "chart-4",
  rainbow: 0,
  intensity: "normal",
  brightness: 1,
  glow: 0.3,
  grain: 0.15,
  edgeFade: 0,
  opacity: 1,
  speed: 1,
  colorSpeed: 0.5,
  followPointer: true,
  pointerPull: 1,
  clickEffect: true,
  entrance: true,
  seed: 108,
};

/** The colours in use, as CSS values. */
export const dawnGlowColors = (look: DawnGlowLook): string[] =>
  [look.color1, look.color2, look.color3, look.color4, look.color5]
    .filter((color) => color !== "transparent")
    .map(tokenColor);

/** A still version of the curtain and the wave in their own colours, as CSS gradients. */
export const dawnGlowStill = (look: DawnGlowLook): CSSProperties => {
  const colors = dawnGlowColors(look);
  const across = colors
    .map((color, index) => `${color} ${(index / Math.max(1, colors.length - 1)) * 100}%`)
    .join(", ");
  const colours = `linear-gradient(90deg, ${across}${colors.length > 1 ? "" : `, ${colors[0]}`})`;
  const at = look.position * 100;
  const far = 4 + look.spread * 14;
  const reach = look.height * 120;
  return {
    opacity: look.opacity,
    ...(look.shape === "wave"
      ? {
          backgroundImage: `radial-gradient(ellipse 24% 2.4% at 30% ${at}%, white, transparent), radial-gradient(ellipse 18% 2% at 76% ${at}%, white, transparent), ${colours}`,
          maskImage: `linear-gradient(transparent ${at - far}%, black ${at}%, transparent ${at + far}%)`,
        }
      : {
          backgroundImage: colours,
          maskImage: `radial-gradient(ellipse 95% ${reach}% at 40% ${look.origin === "top" ? 0 : 100}%, black 55%, transparent)`,
        }),
  };
};
