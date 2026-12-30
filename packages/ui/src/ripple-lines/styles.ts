import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const rippleLinesStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
    fallback: "absolute inset-0",
  },
});

export interface RippleLinesProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "backwaters"
   */
  preset?: "backwaters" | "thread-curtain" | "monsoon-wind" | "veena-strings" | "kite-tails";
  /**
   * Lines side by side over the whole box that swell together, or a few ribbons of lines that cross in an empty box.
   * @default "swell"
   */
  mode?: "swell" | "float";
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
   * How many lines fill the box with `swell`. In a small box there are fewer, so they never run together.
   * @default 72
   */
  lines?: number;
  /**
   * How thick a line is at rest, in px.
   * @default 1
   */
  lineWidth?: number;
  /**
   * Whole lines, dashes or dots.
   * @default "solid"
   */
  lineStyle?: "solid" | "dashed" | "dots";
  /**
   * How many ribbons float in the box.
   * @default 3
   */
  bands?: number;
  /**
   * How many lines each ribbon has.
   * @default 10
   */
  linesEach?: number;
  /**
   * How far apart the lines of a ribbon are where it lies flat, in px.
   * @default 10
   */
  lineGap?: number;
  /**
   * Which way the lines run, in degrees: 0 is level and 90 is upright.
   * @default 30
   */
  angle?: number;
  /**
   * How far the lines bend.
   * @default 1
   */
  waveHeight?: number;
  /**
   * How long each bend is.
   * @default 1
   */
  waveSize?: number;
  /**
   * How differently neighbouring lines bend, and how often a ribbon turns over.
   * @default 1
   */
  twist?: number;
  /**
   * How far apart the ribbons stand.
   * @default 1
   */
  spread?: number;
  /**
   * How far one end of the ribbons comes closer, in degrees.
   * @default 0
   */
  tilt?: number;
  /**
   * How far the view turns toward the pointer.
   * @default 1
   */
  lean?: number;
  /**
   * The lines at rest with `swell`, or one edge of a ribbon: a theme colour, or any CSS colour.
   * @default "faint-foreground"
   */
  color?:
    | "faint-foreground"
    | "muted-foreground"
    | "border"
    | "accent-subtle"
    | ColorToken
    | CssColor;
  /**
   * The light along the lines, or the middle of a ribbon.
   * @default "accent"
   */
  color2?: ColorToken | CssColor;
  /**
   * What that light runs into further along, or the other edge of a ribbon.
   * @default "chart-5"
   */
  color3?: ColorToken | CssColor;
  /**
   * How strong the light on the lines is. At 0 they are lit evenly, and `swell` gathers them into folds.
   * @default 1
   */
  highlight?: number;
  /**
   * How broad that light is.
   * @default 1
   */
  highlightWidth?: number;
  /**
   * How soft the ribbons further back are.
   * @default 0.5
   */
  depthBlur?: number;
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
   * @default 0.1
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
   * How fast the colours travel along the lines.
   * @default 0.3
   */
  colorSpeed?: number;
  /**
   * Sends a band of light over the lines that brightens each one as it passes.
   * @default false
   */
  scan?: boolean;
  /**
   * Holds it where it is.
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
   * How far from the pointer it answers.
   * @default 1
   */
  pointerSize?: number;
  /**
   * How far the ribbons part around the pointer. Below 0 they are drawn in to it.
   * @default 1
   */
  bendStrength?: number;
  /**
   * How much the lines wobble as they settle.
   * @default 0.5
   */
  bounce?: number;
  /**
   * How long they take to settle, in seconds.
   * @default 1.2
   */
  returnTime?: number;
  /**
   * A click or a tap sends a ring through the lines, or stirs the ribbons into a curl.
   * @default true
   */
  clickEffect?: boolean;
  /**
   * The lines draw in from one side, or swell out of flat ones, when they first show.
   * @default true
   */
  entrance?: boolean;
  /**
   * Picks the arrangement. The same seed always gives the same one.
   * @default 108
   */
  seed?: number;
  /** How far the lines are softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the lines take to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything a drawing is told, with every prop filled in. */
export type RippleLinesLook = Required<
  Omit<
    RippleLinesProps,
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
export const rippleLinesDefaults: RippleLinesLook = {
  mode: "swell",
  quality: "medium",
  scale: 1,
  lines: 72,
  lineWidth: 1,
  lineStyle: "solid",
  bands: 3,
  linesEach: 10,
  lineGap: 10,
  angle: 30,
  waveHeight: 1,
  waveSize: 1,
  twist: 1,
  spread: 1,
  tilt: 0,
  lean: 1,
  color: "faint-foreground",
  color2: "accent",
  color3: "chart-5",
  highlight: 1,
  highlightWidth: 1,
  depthBlur: 0.5,
  brightness: 1,
  glow: 0.3,
  grain: 0.1,
  edgeFade: 0,
  opacity: 1,
  speed: 1,
  colorSpeed: 0.3,
  scan: false,
  followPointer: true,
  pointerPull: 1,
  pointerSize: 1,
  bendStrength: 1,
  bounce: 0.5,
  returnTime: 1.2,
  clickEffect: true,
  entrance: true,
  seed: 108,
};

/** The colours in use, as CSS values. */
export const rippleLinesColors = (look: RippleLinesLook): string[] =>
  [look.color, look.color2, look.color3].map(tokenColor);

/** A still version of each mode in its own colours, as CSS gradients, without WebGL2. */
export const rippleLinesStill = (look: RippleLinesLook): CSSProperties => {
  const [a = "", b = a, c = b] = rippleLinesColors(look);
  const ink = (color: string, share: number) =>
    `color-mix(in oklab, ${color} ${share}%, transparent)`;
  if (look.mode === "float") {
    // Rings so large that only an arc of them crosses the box.
    const ribbon = (color: string, at: string, from: number) =>
      `radial-gradient(circle at ${at}, ${Array.from({ length: 6 }, (_, i) => {
        const r = from + i * 1.1;
        return `transparent ${r - 0.2}%, ${ink(color, 95 - i * 10)} ${r}%, transparent ${r + 0.2}%`;
      }).join(", ")})`;
    return {
      opacity: look.opacity,
      backgroundImage: [
        ribbon(a, "45% 190%", 62),
        ribbon(b, "20% -110%", 58),
        ribbon(c, "90% 230%", 70),
      ].join(", "),
    };
  }
  const run = 90 - look.angle;
  const gap = Math.max(8, Math.round(1150 / look.lines));
  const line = look.lineWidth;
  return {
    opacity: look.opacity,
    backgroundImage: [
      `linear-gradient(${run + 90}deg, transparent 30%, ${ink(b, 70 * look.highlight)} 52%, ${ink(c, 45 * look.highlight)} 62%, transparent 80%)`,
      `linear-gradient(${ink(a, 70)}, ${ink(a, 70)})`,
    ].join(", "),
    maskImage: `repeating-linear-gradient(${run + 90}deg, black 0 ${line}px, transparent ${line + 0.5}px ${gap}px)`,
  };
};
