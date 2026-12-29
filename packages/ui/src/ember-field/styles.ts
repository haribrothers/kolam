import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const emberFieldStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
    fallback: "absolute inset-0",
  },
});

/** `style` picks the look here, so the box takes its inline styles from a class instead. */
export interface EmberFieldProps extends Omit<ComponentProps<"div">, "style" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "ember-tide"
   */
  preset?:
    | "ember-tide"
    | "neon-temple"
    | "havan-swirl"
    | "marbled-silk"
    | "old-television"
    | "test-card"
    | "hearth"
    | "banked-coals";
  /**
   * Two broad neon ribbons that wind through each other, wet paint in one whirl, blocky shapes on an old curved screen, or slow glowing pools.
   * @default "wave"
   */
  style?: "wave" | "swirl" | "screen" | "currents";
  /**
   * `crt` puts any style on a curved old screen with still scan lines. `screen` always has it.
   * @default "none"
   */
  finish?: "none" | "crt";
  /**
   * How finely it is drawn. It comes down by itself where the graphics card can't keep up.
   * @default "medium"
   */
  quality?: "medium" | "low" | "high";
  /**
   * How large the whole drawing is.
   * @default 1
   */
  scale?: number;
  /**
   * wave: how thick the ribbons are.
   * @default 1
   */
  thickness?: number;
  /**
   * wave: how much of a ribbon burns white.
   * @default 0.5
   */
  core?: number;
  /**
   * wave: how far the ribbons swing as they wind.
   * @default 1
   */
  bend1?: number;
  /**
   * wave: how far the smaller waves push them.
   * @default 1
   */
  bend2?: number;
  /**
   * wave: how near you are to the ribbons.
   * @default 1
   */
  zoom?: number;
  /**
   * swirl, currents: how much dark there is between the colours.
   * @default 0.4
   */
  contrast?: number;
  /**
   * swirl: how tightly the paint is wound.
   * @default 1
   */
  swirl?: number;
  /**
   * swirl, currents: how finely it folds.
   * @default 0.5
   */
  detail?: number;
  /**
   * swirl: how large its pixels are.
   * @default 2
   */
  pixelSize?: number;
  /**
   * screen: how far the shapes bulge.
   * @default 1
   */
  waveHeight?: number;
  /**
   * screen: how many shapes there are.
   * @default 1
   */
  waveCount?: number;
  /**
   * screen: how many tones it has, the darkest one off.
   * @default 3
   */
  tones?: number;
  /**
   * screen: how many blocks there are across.
   * @default 80
   */
  columns?: number;
  /**
   * currents: how far the pools curl.
   * @default 1
   */
  bend?: number;
  /**
   * wave, currents: which way it runs, in degrees.
   * @default 0
   */
  angle?: number;
  /**
   * wave, swirl: how far it is moved across, in box heights.
   * @default 0
   */
  offsetX?: number;
  /**
   * wave, swirl: how far it is moved down, in box heights.
   * @default 0
   */
  offsetY?: number;
  /**
   * The first colour: a theme colour, or any CSS colour.
   * @default "chart-5"
   */
  color?: ColorToken | CssColor;
  /**
   * The second colour, or `transparent` to leave it out. `screen` without one is all in tones of the first.
   * @default "chart-3"
   */
  color2?: "transparent" | ColorToken | CssColor;
  /**
   * swirl: the colour in the gaps, shown much darker. currents: the third one. `transparent` for none.
   * @default "chart-4"
   */
  color3?: "transparent" | ColorToken | CssColor;
  /**
   * currents: the fourth colour, or `transparent` for none.
   * @default "transparent"
   */
  color4?: "transparent" | ColorToken | CssColor;
  /**
   * currents: the fifth colour, or `transparent` for none.
   * @default "transparent"
   */
  color5?: "transparent" | ColorToken | CssColor;
  /**
   * How bright it is, or how strong its ink on a light ground.
   * @default 1
   */
  brightness?: number;
  /**
   * How much light spills from it.
   * @default 0.6
   */
  glow?: number;
  /**
   * swirl: how strongly a lamp shines on the wet paint.
   * @default 0.6
   */
  lighting?: number;
  /**
   * Film grain, 0 to 1.
   * @default 0
   */
  grain?: number;
  /**
   * How far it fades toward the edges of the box, 0 to 1.
   * @default 0
   */
  edgeFade?: number;
  /**
   * How much of it shows over the ground.
   * @default 1
   */
  opacity?: number;
  /**
   * On the old screen: how long what was lit goes on glowing.
   * @default 0.5
   */
  afterglow?: number;
  /**
   * On the old screen: how much the glass bulges.
   * @default 0.5
   */
  roundScreen?: number;
  /**
   * On the old screen: how round its corners are.
   * @default 0.3
   */
  corners?: number;
  /**
   * On the old screen: how dark the lines across it are.
   * @default 0.35
   */
  screenLines?: number;
  /**
   * On the old screen: how many lines there are.
   * @default 180
   */
  screenLineCount?: number;
  /**
   * On the old screen: the fine pattern its light comes through.
   * @default "stripes"
   */
  screenPattern?: "stripes" | "dots" | "slots" | "none";
  /**
   * On the old screen: how strong that pattern is.
   * @default 0.5
   */
  patternStrength?: number;
  /**
   * On the old screen: how much light spreads in the glass.
   * @default 0.4
   */
  bloom?: number;
  /**
   * On the old screen: how far it spreads.
   * @default 0.4
   */
  bloomSize?: number;
  /**
   * On the old screen: how far its colours split.
   * @default 0.4
   */
  fringe?: number;
  /**
   * On the old screen: how much weak reception pushes its rows aside.
   * @default 0.2
   */
  interference?: number;
  /**
   * On the old screen: how dark it is toward the corners.
   * @default 0.5
   */
  vignette?: number;
  /**
   * How fast it moves. 0 stops it.
   * @default 1
   */
  speed?: number;
  /**
   * wave: how fast the second ribbon moves beside the first.
   * @default 0.8
   */
  speed2?: number;
  /**
   * wave: the second ribbon moves the other way.
   * @default true
   */
  opposite?: boolean;
  /**
   * swirl: how fast the whole whirl turns, and which way.
   * @default 0.5
   */
  turn?: number;
  /**
   * Holds it at the moment it is at.
   * @default false
   */
  paused?: boolean;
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
   * How far around the pointer it answers.
   * @default 1
   */
  pointerSize?: number;
  /**
   * A click sends a swell through it, spins a whirlpool, or changes the channel.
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
  /** How far it is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far it takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything a drawing is told, with every prop filled in. */
export type EmberFieldLook = Required<
  Omit<
    EmberFieldProps,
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
export const emberFieldDefaults: EmberFieldLook = {
  style: "wave",
  finish: "none",
  quality: "medium",
  scale: 1,
  thickness: 1,
  core: 0.5,
  bend1: 1,
  bend2: 1,
  zoom: 1,
  contrast: 0.4,
  swirl: 1,
  detail: 0.5,
  pixelSize: 2,
  waveHeight: 1,
  waveCount: 1,
  tones: 3,
  columns: 80,
  bend: 1,
  angle: 0,
  offsetX: 0,
  offsetY: 0,
  color: "chart-5",
  color2: "chart-3",
  color3: "chart-4",
  color4: "transparent",
  color5: "transparent",
  brightness: 1,
  glow: 0.6,
  lighting: 0.6,
  grain: 0,
  edgeFade: 0,
  opacity: 1,
  afterglow: 0.5,
  roundScreen: 0.5,
  corners: 0.3,
  screenLines: 0.35,
  screenLineCount: 180,
  screenPattern: "stripes",
  patternStrength: 0.5,
  bloom: 0.4,
  bloomSize: 0.4,
  fringe: 0.4,
  interference: 0.2,
  vignette: 0.5,
  speed: 1,
  speed2: 0.8,
  opposite: true,
  turn: 0.5,
  followPointer: true,
  pointerPull: 1,
  pointerSize: 1,
  clickEffect: true,
  entrance: true,
  seed: 108,
};

/** How many of the colours each style uses. */
export const emberFieldColorCount = { wave: 2, swirl: 3, screen: 2, currents: 5 };

/** The colours in use, as CSS values. */
export const emberFieldColors = (look: EmberFieldLook): string[] =>
  [look.color, look.color2, look.color3, look.color4, look.color5]
    .slice(0, emberFieldColorCount[look.style])
    .filter((color) => color !== "transparent")
    .map(tokenColor);

/** A still version of each style in its own colours, without WebGL2. */
export const emberFieldStill = (look: EmberFieldLook): CSSProperties => {
  const colors = emberFieldColors(look);
  const hue = (at: number) => colors[at % colors.length] ?? "";
  const fade = (at: number, share: number) =>
    `color-mix(in oklab, ${hue(at)} ${share}%, transparent)`;
  // A bright band bent round an ellipse: where its middle is, and how wide and high it is.
  const band = (at: number, place: string, size: string) =>
    `radial-gradient(${size} at ${place}, transparent 78%, ${fade(at, 30)} 84%, ${hue(at)} 90%, ${fade(at, 30)} 96%, transparent)`;
  // Between the paint lies a much darker third colour.
  const gap = `color-mix(in oklab, ${hue(2)} 22%, black)`;
  const stills: Record<EmberFieldLook["style"], CSSProperties> = {
    wave: {
      background: [
        band(0, "32% 50%", "30% 16%"),
        band(1, "64% 50%", "34% 18%"),
        band(0, "86% 52%", "18% 10%"),
        band(1, "14% 48%", "16% 9%"),
      ].join(", "),
    },
    swirl: {
      // Rings that don't share a middle, so they look wound round each other.
      background: [
        `radial-gradient(circle at 47% 53%, ${hue(1)} 13%, ${hue(0)} 13.3% 15%, ${gap} 15.3% 17%, transparent 17.3%)`,
        `radial-gradient(circle at 53% 49%, ${hue(0)} 25%, ${hue(1)} 25.3% 28%, ${gap} 28.3% 31%, transparent 31.3%)`,
        `radial-gradient(circle at 45% 52%, ${hue(1)} 40%, ${gap} 40.3% 42%, ${hue(0)} 42.3% 58%, ${gap} 58.3% 61%, ${hue(1)} 61.3% 67%, ${hue(0)} 67.3%)`,
      ].join(", "),
    },
    screen: {
      // Bright shapes, each with a dim band of its own colour or the second one round it.
      background: [
        ["20% 28%", "20% 24%"],
        ["58% 34%", "15% 28%"],
        ["84% 66%", "18% 22%"],
        ["36% 80%", "22% 18%"],
      ]
        .map(
          ([place, size]) =>
            `radial-gradient(${size} at ${place}, ${hue(0)} 66%, ${fade(1, 40)} 67% 99%, transparent)`,
        )
        .join(", "),
    },
    currents: {
      background: [
        ["26% 62%", "38% 34%"],
        ["70% 34%", "34% 30%"],
        ["82% 82%", "28% 26%"],
        ["44% 18%", "22% 18%"],
      ]
        .map(
          ([place, size], i) =>
            `radial-gradient(${size} at ${place}, ${hue(i)}, ${fade(i, 45)} 45%, transparent)`,
        )
        .join(", "),
    },
  };
  const screen = look.style === "screen" || look.finish === "crt";
  return {
    ...stills[look.style],
    opacity: look.opacity,
    ...(screen ? { maskImage: "repeating-linear-gradient(black 0 2px, transparent 3px 4px)" } : {}),
  };
};
