import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const perspectiveGridStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
    fallback: "absolute inset-0",
  },
});

export interface PerspectiveGridProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "temple-courtyard"
   */
  preset?: "temple-courtyard" | "salt-pans" | "long-corridor" | "lamp-gallery";
  /**
   * A floor that runs to a glowing horizon, or a long, dark room seen from inside.
   * @default "floor"
   */
  shape?: "floor" | "room";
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
   * How many squares cross the front of the floor. A room has half as many again.
   * @default 16
   */
  cells?: number;
  /**
   * How thick a line is, in px. It is thicker in front and thinner far away.
   * @default 1.5
   */
  lineWidth?: number;
  /**
   * Whole lines, dashes or dots.
   * @default "solid"
   */
  lineStyle?: "solid" | "dashed" | "dots";
  /**
   * How far down the box the horizon is, as a percentage.
   * @default 42
   */
  horizon?: number;
  /**
   * How far back it runs: how stretched the floor is, or how long the room.
   * @default 1
   */
  depth?: number;
  /**
   * How far the view moves with the pointer.
   * @default 1
   */
  lean?: number;
  /**
   * The grid: a theme colour, or any CSS colour.
   * @default "chart-3"
   */
  color?: ColorToken | CssColor;
  /**
   * The glow on the horizon, and the light that scans.
   * @default "accent"
   */
  color2?: ColorToken | CssColor;
  /**
   * The light under the pointer, and of a click.
   * @default "chart-2"
   */
  color3?: ColorToken | CssColor;
  /**
   * How much the lines dim with distance.
   * @default 0.8
   */
  depthFade?: number;
  /**
   * How much light lies on the squares themselves, and how dark the corners of a room are.
   * @default 0.8
   */
  shading?: number;
  /**
   * How polished the floor is.
   * @default 0.6
   */
  reflection?: number;
  /**
   * Fine points sparkle where lines cross.
   * @default true
   */
  points?: boolean;
  /**
   * How bright it is.
   * @default 1
   */
  brightness?: number;
  /**
   * How far light spills from the bright parts.
   * @default 0.4
   */
  glow?: number;
  /**
   * A fine grain over it.
   * @default 0.08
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
   * Holds it where it is.
   * @default false
   */
  paused?: boolean;
  /**
   * Sends light through it: a band over the floor, or a frame along all four walls.
   * @default false
   */
  scan?: boolean;
  /**
   * Away from the viewer, toward them, or one after the other.
   * @default "far"
   */
  scanTo?: "far" | "near" | "both";
  /**
   * How long the light takes to pass, in seconds.
   * @default 4
   */
  scanTime?: number;
  /**
   * How long it waits before it comes again, in seconds.
   * @default 2
   */
  scanPause?: number;
  /**
   * How thick the light is, and a click's ring.
   * @default 1
   */
  scanWidth?: number;
  /**
   * How long a glow it leaves behind it.
   * @default 0.5
   */
  scanTrail?: number;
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
   * A click or a tap sends light out from where it is.
   * @default true
   */
  clickEffect?: boolean;
  /**
   * A ring that runs over the grid from the place clicked, a scan of its own, or nothing.
   * @default "ring"
   */
  clickStyle?: "ring" | "scan" | "none";
  /**
   * The grid runs out from the viewer when it first shows.
   * @default true
   */
  entrance?: boolean;
  /**
   * Picks the arrangement. The same seed always gives the same one.
   * @default 108
   */
  seed?: number;
  /** How far the grid is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the grid takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything a drawing is told, with every prop filled in. */
export type PerspectiveGridLook = Required<
  Omit<
    PerspectiveGridProps,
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
export const perspectiveGridDefaults: PerspectiveGridLook = {
  shape: "floor",
  quality: "medium",
  scale: 1,
  cells: 16,
  lineWidth: 1.5,
  lineStyle: "solid",
  horizon: 42,
  depth: 1,
  lean: 1,
  color: "chart-3",
  color2: "accent",
  color3: "chart-2",
  depthFade: 0.8,
  shading: 0.8,
  reflection: 0.6,
  points: true,
  brightness: 1,
  glow: 0.4,
  grain: 0.08,
  edgeFade: 0,
  opacity: 1,
  speed: 1,
  scan: false,
  scanTo: "far",
  scanTime: 4,
  scanPause: 2,
  scanWidth: 1,
  scanTrail: 0.5,
  followPointer: true,
  pointerPull: 1,
  pointerSize: 1,
  clickEffect: true,
  clickStyle: "ring",
  entrance: true,
  seed: 108,
};

/** The colours in use, as CSS values. */
export const perspectiveGridColors = (look: PerspectiveGridLook): string[] =>
  [look.color, look.color2, look.color3].map(tokenColor);

/** A still version of each shape in its own colours, as CSS gradients, without WebGL2. */
export const perspectiveGridStill = (look: PerspectiveGridLook): CSSProperties => {
  const [a = "", b = a] = perspectiveGridColors(look);
  const ink = (color: string, share: number) =>
    `color-mix(in oklab, ${color} ${share}%, transparent)`;
  const line = (way: string, at: number, share: number) =>
    `linear-gradient(${way}, transparent calc(${at}% - 1px), ${ink(a, share)} ${at}%, transparent calc(${at}% + 1px))`;
  // Lines closer together the further away they are.
  const steps = [0.12, 0.2, 0.3, 0.44, 0.64, 0.92];
  if (look.shape === "room") {
    const wall = (way: string) => `linear-gradient(${way}, ${ink(a, 24)}, transparent 33%)`;
    return {
      opacity: look.opacity,
      backgroundImage: [
        `linear-gradient(${ink(b, 80)}, ${ink(b, 80)})`,
        ...["to right", "to left", "to bottom", "to top"].map(wall),
        ...steps.flatMap((step) => [
          line("to right", 33 * (1 - step), 60 * step),
          line("to left", 33 * (1 - step), 60 * step),
        ]),
      ].join(", "),
      backgroundSize: `34% 2px, ${Array(16).fill("100% 100%").join(", ")}`,
      backgroundPosition: "50% 66%",
      backgroundRepeat: "no-repeat",
    };
  }
  const { horizon } = look;
  return {
    opacity: look.opacity,
    backgroundImage: [
      `radial-gradient(50% 3px at 50% ${horizon}%, ${ink(b, 100)}, transparent)`,
      `radial-gradient(50% 9% at 50% ${horizon}%, ${ink(b, 45)}, transparent)`,
      ...steps.map((step) => line("to bottom", horizon + (100 - horizon) * step, 25 + 60 * step)),
      `conic-gradient(from 90deg at 50% ${horizon}%, ${Array.from({ length: 17 }, (_, i) => {
        const at = 10 * (i + 1);
        return `transparent ${at - 0.2}deg, ${ink(a, 55)} ${at}deg, transparent ${at + 0.2}deg`;
      }).join(", ")})`,
    ].join(", "),
  };
};
