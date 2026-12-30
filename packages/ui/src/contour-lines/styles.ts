import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const contourLinesStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    // The canvas, or the still picture in its place.
    canvas: "block size-full select-none",
  },
});

export interface ContourLinesProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "nilgiri-dawn"
   */
  preset?:
    | "nilgiri-dawn"
    | "tea-slopes"
    | "deccan-dusk"
    | "ladakh-night"
    | "nilgiri-map"
    | "river-bed";
  /**
   * `landscape` looks out over the hills to the horizon; `map` looks straight down on them.
   * @default "landscape"
   */
  view?: "landscape" | "map";
  /**
   * How finely it is drawn. It comes down by itself where the graphics card can't keep up.
   * @default "medium"
   */
  quality?: "medium" | "low" | "high";
  /**
   * How many heights have a line.
   * @default 24
   */
  lines?: number;
  /**
   * How thick a line is, in px.
   * @default 1
   */
  lineWidth?: number;
  /**
   * Every fifth line is stronger, as on a map.
   * @default true
   */
  strongLines?: boolean;
  /**
   * Now and then a few bands of lines slip sideways, at most 3 times a second: how far they go.
   * @default 0
   */
  glitch?: number;
  /**
   * landscape: small marks on the land, at even steps.
   * @default "none"
   */
  markers?: "none" | "plus" | "dots";
  /**
   * How wide the hills are.
   * @default 1
   */
  scale?: number;
  /**
   * How many smaller hills and folds lie between the large ones.
   * @default 0.3
   */
  detail?: number;
  /**
   * landscape: how high the hills stand.
   * @default 1
   */
  elevation?: number;
  /**
   * landscape: how far it looks down on the land, in degrees.
   * @default 32
   */
  tilt?: number;
  /**
   * landscape: how far off the land begins. Above 0 its near edge shows.
   * @default 0
   */
  nearRow?: number;
  /**
   * The lines: a theme colour, or any CSS colour.
   * @default "accent"
   */
  color?: "faint-foreground" | ColorToken | CssColor;
  /**
   * A second colour for the lines on high ground, which the others run into.
   * @default "transparent"
   */
  color2?: "transparent" | "faint-foreground" | ColorToken | CssColor;
  /**
   * How bright it is, or how strong its ink on a light ground.
   * @default 1
   */
  brightness?: number;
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
   * How much light spills from the lines.
   * @default 0.6
   */
  glow?: number;
  /**
   * landscape: how much the far hills fade into the air.
   * @default 0.4
   */
  haze?: number;
  /**
   * landscape: how soft the far lines are.
   * @default 0.5
   */
  depthBlur?: number;
  /**
   * How fast the land drifts. 0 stops it.
   * @default 1
   */
  speed?: number;
  /**
   * How fast the land changes shape as it drifts.
   * @default 1
   */
  change?: number;
  /**
   * Which way the land drifts.
   * @default "toward"
   */
  heading?: "toward" | "away" | "left" | "right";
  /**
   * Holds it at the moment it is at.
   * @default false
   */
  paused?: boolean;
  /**
   * The land answers the pointer.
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
   * `raise` lifts a hill under the pointer, `trace` lights the lines at its height, and `light` shines a lamp.
   * @default "raise"
   */
  pointerEffect?: "raise" | "trace" | "light";
  /**
   * How much the pointer leaves behind it.
   * @default 0.8
   */
  trail?: number;
  /**
   * landscape: how far the view leans with the pointer.
   * @default 0.5
   */
  lean?: number;
  /**
   * A click sends light out over the land.
   * @default true
   */
  clickEffect?: boolean;
  /**
   * landscape: a ring of light, or a hill that rises and settles.
   * @default "ring"
   */
  clickStyle?: "ring" | "hill";
  /**
   * The hills rise, or the map draws itself, when it first shows.
   * @default true
   */
  entrance?: boolean;
  /**
   * Picks the arrangement. The same seed always gives the same one.
   * @default 108
   */
  seed?: number;
  /**
   * How far the lines are softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected.
   * @default "soft"
   */
  quietZone?: "soft" | "clear" | "off";
  /**
   * How far the quiet zone reaches past the marked content, in px: 0 to 96.
   * @default 16
   */
  quietPadding?: number;
  /**
   * How far the lines take to come back to full strength, in px: 0 to 240.
   * @default 80
   */
  quietFeather?: number;
  /**
   * The quiet zone's outline.
   * @default "ellipse"
   */
  quietShape?: "ellipse" | "box";
}

/** Everything a drawing is told, with every prop filled in. */
export type ContourLinesLook = Required<
  Omit<
    ContourLinesProps,
    | keyof ComponentProps<"div">
    | "preset"
    | "paused"
    | "quietZone"
    | "quietPadding"
    | "quietFeather"
    | "quietShape"
  >
> & { color: string };

/** What each prop is when neither it nor the preset sets it. */
export const contourLinesDefaults: ContourLinesLook = {
  view: "landscape",
  quality: "medium",
  lines: 24,
  lineWidth: 1,
  strongLines: true,
  markers: "none",
  scale: 1,
  detail: 0.3,
  elevation: 1,
  tilt: 32,
  nearRow: 0,
  color: "accent",
  color2: "transparent",
  brightness: 1,
  grain: 0,
  edgeFade: 0,
  opacity: 1,
  glow: 0.6,
  haze: 0.4,
  depthBlur: 0.5,
  speed: 1,
  change: 1,
  heading: "toward",
  followPointer: true,
  pointerPull: 1,
  pointerSize: 1,
  pointerEffect: "raise",
  trail: 0.8,
  lean: 0.5,
  clickEffect: true,
  clickStyle: "ring",
  entrance: true,
  glitch: 0,
  seed: 108,
};

/** The colours in use, as CSS values. */
export const contourLinesColors = ({ color, color2 }: ContourLinesLook): string[] =>
  [color, color2 === "transparent" ? color : color2].map(tokenColor);

/** Where each hill of the still picture stands in a box 100 × 60, the farthest first, and its size. */
const stillHills = [
  [30, 8, 9],
  [74, 11, 12],
  [96, 24, 11],
  [14, 26, 15],
  [52, 27, 13],
  [84, 44, 19],
  [34, 54, 22],
] as const;

/**
 * The still SVG's rings, each a shape that hides what is behind it. In the landscape every hill is a
 * stack of rings that grow smaller as they climb; on the map they lie one inside another.
 */
export const contourPaths = ({ view, lines }: ContourLinesLook) => {
  const flat = view === "map";
  const rings = Math.max(3, Math.round(lines / 3));
  return stillHills.flatMap(([left, top, size], hill) =>
    Array.from({ length: rings }, (_, ring) => {
      const at = ring / (rings - 1);
      const wide = size * (1.08 - at) ** 0.8;
      const points = Array.from({ length: 48 }, (__, step) => {
        const angle = (step / 48) * Math.PI * 2;
        const bend = 1 + 0.07 * Math.sin(angle * 2 + hill) + 0.05 * Math.sin(angle * 3 + hill * 2);
        const x = left + Math.cos(angle) * wide * bend;
        const y = top + Math.sin(angle) * wide * bend * (flat ? 0.9 : 0.5);
        return `${x.toFixed(1)} ${(y - (flat ? 0 : size * 0.7 * at)).toFixed(1)}`;
      });
      return { d: `M${points.join("L")}Z`, high: Math.round(at * 100), strong: ring % 5 === 0 };
    }),
  );
};
