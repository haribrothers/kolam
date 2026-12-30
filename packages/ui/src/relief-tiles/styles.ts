import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const reliefTilesStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
    fallback: "absolute inset-0",
  },
});

export interface ReliefTilesProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "athangudi"
   */
  preset?: "athangudi" | "river-pebbles" | "marble-court" | "noon-courtyard" | "night-market";
  /**
   * The outline of each tile.
   * @default "square"
   */
  shape?: "square" | "round";
  /**
   * How wide a tile is a little above the middle of the box, in px. Those in front are larger.
   * @default 64
   */
  cell?: number;
  /**
   * The straight gap between tiles, in px.
   * @default 4
   */
  gap?: number;
  /**
   * How round a square tile's corners are.
   * @default 0.35
   */
  roundness?: number;
  /**
   * How softly a tile's edge rolls down to the gap.
   * @default 0.5
   */
  softness?: number;
  /**
   * How domed a tile's top is, like a cushion.
   * @default 0.5
   */
  bulge?: number;
  /**
   * How glossy the tiles are: sharper, brighter highlights.
   * @default 0.7
   */
  gloss?: number;
  /**
   * The colour of the tiles themselves, kept dark under the lights.
   * @default "foreground"
   */
  color?: ColorToken | CssColor;
  /**
   * How high the swells lift the tiles.
   * @default 0.6
   */
  height?: number;
  /**
   * How broad the swells are.
   * @default 1
   */
  waveSize?: number;
  /**
   * How far the grid is turned, in degrees.
   * @default 35
   */
  angle?: number;
  /**
   * How steeply the floor is seen: 0 at a low slant, 1 from high above.
   * @default 0.5
   */
  tilt?: number;
  /**
   * Scales the whole floor.
   * @default 1
   */
  zoom?: number;
  /**
   * How far the floor reaches before it fades into the page.
   * @default 0.5
   */
  depth?: number;
  /**
   * Where the two lights are: one on each side, behind the floor, or above it.
   * @default "split"
   */
  lighting?: "split" | "behind" | "above";
  /**
   * The colour of the first light.
   * @default "accent"
   */
  light1?: ColorToken | CssColor;
  /**
   * The colour of the second light.
   * @default "chart-2"
   */
  light2?: ColorToken | CssColor;
  /**
   * How bright the light is.
   * @default 1
   */
  brightness?: number;
  /**
   * The soft glow round the brightest highlights.
   * @default 0.3
   */
  glow?: number;
  /**
   * How far each light reaches across the floor.
   * @default 1
   */
  scale?: number;
  /**
   * Film grain, 0 to 1.
   * @default 0.2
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
   * Picks other swells and another look for each tile, 1 to 999.
   * @default 108
   */
  seed?: number;
  /**
   * How many pixels it draws: fewer is lighter work.
   * @default "medium"
   */
  quality?: "medium" | "low" | "high";
  /**
   * How fast the floor rolls and the lights drift. 0 stops them.
   * @default 1
   */
  speed?: number;
  /**
   * Holds it at the moment it is at.
   * @default false
   */
  paused?: boolean;
  /**
   * How strongly a ring of raised tiles travels outward from time to time. 0 is off.
   * @default 1
   */
  pulse?: number;
  /**
   * How fast a ring travels.
   * @default 1
   */
  pulseSpeed?: number;
  /**
   * Seconds between two rings.
   * @default 6
   */
  pulseGap?: number;
  /**
   * How wide a ring is.
   * @default 1
   */
  pulseWidth?: number;
  /**
   * Where a ring starts: the middle, or anywhere.
   * @default "center"
   */
  pulseFrom?: "center" | "random";
  /**
   * Tiles near the pointer rise and tip away from it.
   * @default true
   */
  followPointer?: boolean;
  /**
   * How strongly it answers the pointer.
   * @default 1
   */
  pointerPull?: number;
  /**
   * How far round the pointer it answers.
   * @default 1
   */
  pointerSize?: number;
  /**
   * Tiles near the pointer rise, or are pressed down.
   * @default "rise"
   */
  pointerEffect?: "rise" | "press";
  /**
   * A click sends a strong ring of raised tiles outward.
   * @default true
   */
  clickEffect?: boolean;
  /**
   * It lights up tile by tile from the middle when it first shows.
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
export type ReliefTilesLook = Required<
  Omit<
    ReliefTilesProps,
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
export const reliefTilesDefaults: ReliefTilesLook = {
  shape: "square",
  cell: 64,
  gap: 4,
  roundness: 0.35,
  softness: 0.5,
  bulge: 0.5,
  gloss: 0.7,
  color: "foreground",
  height: 0.6,
  waveSize: 1,
  angle: 35,
  tilt: 0.5,
  zoom: 1,
  depth: 0.5,
  lighting: "split",
  light1: "accent",
  light2: "chart-2",
  brightness: 1,
  glow: 0.3,
  scale: 1,
  grain: 0.2,
  edgeFade: 0,
  opacity: 1,
  seed: 108,
  quality: "medium",
  speed: 1,
  pulse: 1,
  pulseSpeed: 1,
  pulseGap: 6,
  pulseWidth: 1,
  pulseFrom: "center",
  followPointer: true,
  pointerPull: 1,
  pointerSize: 1,
  pointerEffect: "rise",
  clickEffect: true,
  entrance: true,
};

/** The colours in use, as CSS values: the tiles, then the two lights. */
export const reliefTilesColors = (look: ReliefTilesLook): string[] => [
  tokenColor(look.color),
  tokenColor(look.light1),
  tokenColor(look.light2),
];

/** Rows of tiles lit from both sides, held still in CSS without WebGL2. */
export const reliefTilesStill = (look: ReliefTilesLook): CSSProperties => {
  const [tile = "", one = "", two = ""] = reliefTilesColors(look);
  const size = Math.round(look.cell * look.zoom);
  const gap = `${Math.max(1, look.gap)}px`;
  return {
    background: [
      `radial-gradient(ellipse 60% 70% at 15% 80%, color-mix(in oklab, ${one} 55%, transparent), transparent)`,
      `radial-gradient(ellipse 60% 70% at 85% 80%, color-mix(in oklab, ${two} 55%, transparent), transparent)`,
      `repeating-linear-gradient(${look.angle}deg, transparent 0 ${size}px, var(--background) ${size}px calc(${size}px + ${gap}))`,
      `repeating-linear-gradient(${look.angle + 90}deg, transparent 0 ${size}px, var(--background) ${size}px calc(${size}px + ${gap}))`,
      `color-mix(in oklab, ${tile} 14%, var(--background))`,
    ].join(", "),
    maskImage: "linear-gradient(transparent, black 45%)",
    opacity: look.opacity,
  };
};
