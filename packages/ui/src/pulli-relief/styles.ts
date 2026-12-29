import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const pulliReliefStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none! absolute inset-0 -z-10",
    canvas: "block size-full select-none",
    fallback: "absolute inset-0",
    word: "sr-only",
  },
});

export interface PulliReliefProps extends ComponentProps<"div"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "draped-silk"
   */
  preset?:
    | "draped-silk"
    | "marina-swell"
    | "temple-pond"
    | "loom-lines"
    | "meter-wall"
    | "lamp-wall"
    | "monsoon-cloud"
    | "mixed-marks";
  /** The mark the surface is drawn in. */
  mark?:
    | "pulli"
    | "slat"
    | "square"
    | "triangle"
    | "diamond"
    | "plus"
    | "ring"
    | "line"
    | "shapes"
    | "glyph";
  /** What the marks show: draped cloth, a sea toward its horizon, a pond of rings, clouds, or a level wall that rises and falls like a sound meter. */
  surface?: "cloth" | "sea" | "pond" | "cloud" | "flat";
  /** The space each mark has, in px: 2 to 40. A touch screen gets twice that, so a quarter as many. */
  cell?: number;
  /** How much of its space the largest mark fills: 0.1 to 1. */
  markSize?: number;
  /** slat: how much of the width of its space it fills: 0.2 to 1. */
  markWidth?: number;
  /** slat: how many times taller than wide its space is: 1 to 4. */
  markHeight?: number;
  /** How round the corners are: 0 to 1. */
  roundness?: number;
  /** How far the marks differ in size from each other: 0 to 1. */
  sizeVariety?: number;
  /** How much the marks grow with the light, rather than only brighten: 0 to 1. */
  growth?: number;
  /** glyph: the characters used, from light to dense. */
  characters?: string;
  /** How large the surface's shapes are: 0.25 to 4. */
  scale?: number;
  /** How high the surface stands: 0 to 2. */
  height?: number;
  /** How much of the crests takes the second colour: 0 to 1. */
  crest?: number;
  /** How much fine detail the surface has: 0 to 1. */
  detail?: number;
  /** How much of the surface is covered in light: 0 to 2. */
  density?: number;
  /** Picks the arrangement. The same seed always gives the same one. */
  seed?: number;
  /** How far the surface lies back, away from the reader: 0 to 1. */
  recede?: number;
  /** Tips the surface back or forward, in degrees: -60 to 60. */
  tiltX?: number;
  /** Tips the surface to one side, in degrees: -60 to 60. */
  tiltY?: number;
  /** How much what is far or low fades into the air: 0 to 1. */
  haze?: number;
  /** Where the light comes from, in degrees: -90 from the left, 0 from above, 90 from the right. */
  lightAngle?: number;
  /** How much the surface gleams: 0 to 2. */
  shine?: number;
  /** How far apart light and dark are: 0 to 3. */
  contrast?: number;
  /** Makes everything lighter or darker: -1 to 1. */
  brightness?: number;
  /** How much soft light lies between the marks: 0 to 1. */
  glow?: number;
  /** How much each mark slowly glimmers on its own: 0 to 1. */
  twinkle?: number;
  /** Prints the tones in a texture instead of smoothly. */
  shading?: "none" | "dots" | "lines" | "crosshatch" | "speckle";
  /** How many steps of tone a shading prints: 2 to 16. */
  tones?: number;
  /** The marks' colour: a theme colour, or any CSS colour. */
  color1?: ColorToken | CssColor;
  /** The colour of the crests, the pointer's light and the rings. */
  color2?: ColorToken | CssColor;
  /** A colour for the shaded side of the surface. */
  color3?: "none" | ColorToken | CssColor;
  /** A colour that lies over parts of the surface. */
  color4?: "none" | ColorToken | CssColor;
  /** What is painted behind the marks. */
  ground?: "transparent" | ColorToken | CssColor;
  /** How solid the whole drawing is. */
  opacity?: number;
  /** How much film grain there is: 0 to 1. */
  grain?: number;
  /** How fast the surface moves: 0 to 3. */
  speed?: number;
  /** Which way the surface heads, in degrees: 0 to 360. */
  direction?: number;
  /** How fast the surface travels that way: 0 to 2. */
  drift?: number;
  /** Holds it where it is. */
  paused?: boolean;
  /** What the pointer does: stirs the surface, lights the marks, makes them swell or clears them. */
  pointerEffect?: "stir" | "light" | "swell" | "clear" | "none";
  /** How far around the pointer it answers, in px: 10 to 400. */
  pointerSize?: number;
  /** How strongly it answers the pointer: 0 to 2. */
  pointerPull?: number;
  /** How long what the pointer did takes to settle, in seconds: 0 to 4. */
  trail?: number;
  /** How far the surface winds round the pointer: 0 to 1. */
  swirl?: number;
  /** slat: how far the slats lean away from the pointer: 0 to 1. */
  lean?: number;
  /** A click sends a ring outward. */
  clickRing?: boolean;
  /** How fast a ring travels. */
  ringSpeed?: number;
  /** How wide a ring is. */
  ringWidth?: number;
  /** How strong a ring is. */
  ringStrength?: number;
  /** Sends a ring by itself every so many seconds. 0 is never. */
  autoRing?: number;
  /** A word whose shape is left empty. It is in the page as text too, for screen readers. */
  cutout?: string;
  /** How much of the box the word takes up: 0.1 to 1. */
  cutoutSize?: number;
  /** Where the marks fade out. */
  fade?: "edges" | "center" | "top" | "bottom" | "none";
  /** How far the fade reaches: 0 to 1. */
  fadeSize?: number;
  /** The marks appear from the centre outward when it first shows, then the surface rises into them. */
  entrance?: boolean;
  /** How long that takes, in seconds. */
  entranceTime?: number;
  /** How far it is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the marks take to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything the drawing is told, with every prop filled in. */
export type PulliReliefLook = Required<
  Omit<
    PulliReliefProps,
    | keyof ComponentProps<"div">
    | "preset"
    | "paused"
    | "quietZone"
    | "quietPadding"
    | "quietFeather"
    | "quietShape"
  >
>;

/** The colours the marks are drawn in, as CSS values: one left out repeats the first. */
export const pulliReliefColors = ({ color1, color2, color3, color4 }: PulliReliefLook): string[] =>
  [color1, color2, color3, color4].map((color) => tokenColor(color === "none" ? color1 : color));

/** A still version for a browser that can't draw it: dots under broad folds of light. */
export const pulliReliefStill = (look: PulliReliefLook): CSSProperties => {
  const [light, crest] = pulliReliefColors(look);
  const dots = (color: string | undefined, share: number) =>
    `radial-gradient(circle, ${color} ${share}%, transparent ${share + 8}%) 0 0 / ${look.cell}px ${look.cell}px`;
  const folds = {
    cloth: "repeating-linear-gradient(115deg, transparent 0 6%, black 13%, transparent 22% 31%)",
    sea: "repeating-radial-gradient(ellipse 160% 22% at 50% 20%, transparent 0 20%, black 45%, transparent 70%)",
    pond: "repeating-radial-gradient(circle at 35% 45%, transparent 0 3%, black 6%, transparent 9%)",
    cloud: "radial-gradient(ellipse 60% 45% at 40% 55%, black 55%, transparent)",
    flat: "linear-gradient(transparent 35%, black 95%)",
  }[look.surface];
  return {
    opacity: look.opacity,
    background: `${dots(crest, 14)}, ${dots(light, 30)}`,
    maskImage: folds,
    WebkitMaskImage: folds,
  };
};
