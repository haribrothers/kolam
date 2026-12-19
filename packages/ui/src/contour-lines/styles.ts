import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const contourLinesStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full",
    fallback: "absolute inset-0 size-full",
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
   * How many small folds the hills have.
   * @default 0.5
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
   * The lines on low ground: a theme colour, or any CSS colour.
   * @default "chart-3"
   */
  color?: "faint-foreground" | ColorToken | CssColor;
  /**
   * The lines on high ground, which the others run into.
   * @default "accent"
   */
  color2?: "faint-foreground" | ColorToken | CssColor;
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
  detail: 0.5,
  elevation: 1,
  tilt: 32,
  nearRow: 0,
  color: "chart-3",
  color2: "accent",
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
  seed: 108,
};

/** The colours in use, as CSS values. */
export const contourLinesColors = ({ color, color2 }: ContourLinesLook): string[] =>
  [color, color2].map(tokenColor);

/**
 * Rows of hills, the farthest first, on a box 100 × 60 for the still SVG: each row is a shape that
 * hides what is behind it. From above they are lines one inside another round two hills.
 */
export const contourPaths = ({ view, lines }: ContourLinesLook) =>
  Array.from({ length: lines }, (_, line) => {
    const at = line / Math.max(1, lines - 1);
    const strong = line % 5 === 2;
    if (view === "map") {
      const size = 4 + (1 - at) * 84;
      const points = Array.from({ length: 60 }, (__, step) => {
        const angle = (step / 60) * Math.PI * 2;
        const bend =
          1 +
          0.16 * Math.sin(angle * 2 + 0.6) +
          0.1 * Math.sin(angle * 3 + 2 + at * 2) +
          0.05 * Math.sin(angle * 5 + 1);
        return `${(64 + Math.cos(angle) * size * bend).toFixed(1)} ${(26 + Math.sin(angle) * size * bend * 0.8).toFixed(1)}`;
      });
      return { d: `M${points.join("L")}Z`, high: Math.round(at * 100), strong };
    }
    const foot = 16 + at ** 1.7 * 52;
    const points = Array.from({ length: 81 }, (__, step) => {
      const x = step * 1.25;
      const away = Math.abs(x - 50) / 50;
      const hill =
        Math.sin(x * (0.16 - at * 0.06) + line * 0.35) +
        0.6 * Math.sin(x * (0.31 - at * 0.1) - line * 0.22 + 2);
      return `${x} ${(foot - Math.max(0, hill + 0.6) * (1.5 + 4.5 * away) * (0.6 + at)).toFixed(1)}`;
    });
    return { d: `M-2 70L${points.join("L")}L102 70Z`, high: Math.round((1 - at) * 100), strong };
  });
