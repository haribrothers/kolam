import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const imageRippleStyles = tv({
  slots: {
    root: "relative isolate block",
    // The real image stays under folds and blocks, which leave nothing open; it goes while a card
    // is torn, so the page shows through the tears.
    image:
      "block size-full object-cover [[data-ripple-style=turbulence][data-rippling]>&]:opacity-0",
    text: "flex size-full items-center justify-center whitespace-nowrap text-center font-bold text-7xl tracking-tight group-data-[rippling]/ripple:opacity-0",
    layer: "pointer-events-none absolute inset-0",
    canvas: "block size-full select-none",
  },
});

/** `style` picks the look here, so the box takes its inline styles from a class instead. */
export interface ImageRippleProps
  extends Omit<ComponentProps<"div">, "style" | "children" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "temple-tank"
   */
  preset?:
    | "temple-tank"
    | "indigo-vat"
    | "tiled-pool"
    | "palace-floor"
    | "palm-leaf"
    | "kite-paper"
    | "signboard"
    | "cinema-hoarding";
  /**
   * What ripples: the image in `src`, or the words in `text`.
   * @default "image"
   */
  target?: "image" | "text";
  /** The image's address. An image from another site ripples only if that site allows it. */
  src?: string;
  /** What the image shows, for people who can't see it. Use "" for a decorative one. */
  alt?: string;
  /**
   * The words that bend when `target` is "text".
   * @default "Monsoon"
   */
  text?: string;
  /** The element the words are, such as "h1" for the page's heading. */
  as?: "h1" | "h2" | "h3" | "p" | "span";
  /**
   * A pool that folds like marbled paper, square blocks that step out of line, or edges that tear and heal.
   * @default "ripple"
   */
  style?: "ripple" | "grid" | "turbulence";
  /**
   * How far the picture bends.
   * @default 1
   */
  strength?: number;
  /**
   * How quickly it settles: 2 is twice as quick.
   * @default 1
   */
  recovery?: number;
  /**
   * How far its colours split where it bends.
   * @default 0.3
   */
  fringe?: number;
  /**
   * How much it moves by itself when nobody touches it.
   * @default 0.2
   */
  idle?: number;
  /**
   * What makes it move: the pointer passing over it, a click, or both.
   * @default "hover"
   */
  trigger?: "hover" | "click" | "both";
  /**
   * A click sends a stronger movement out from where it lands.
   * @default true
   */
  clickEffect?: boolean;
  /**
   * Shows the picture in greys.
   * @default false
   */
  grayscale?: boolean;
  /**
   * How finely the pool is drawn. It comes down by itself where the graphics card can't keep up.
   * @default "medium"
   */
  quality?: "medium" | "low" | "high";
  /**
   * How wide a swell starts, in px.
   * @default 90
   */
  brushSize?: number;
  /**
   * How far each fold curls round.
   * @default 0.5
   */
  swirl?: number;
  /**
   * How many bands each swell folds the picture into.
   * @default 2
   */
  rings?: number;
  /**
   * How many times its first size a swell grows to.
   * @default 2.4
   */
  spread?: number;
  /**
   * How far the pointer moves between swells, in px.
   * @default 56
   */
  trailGap?: number;
  /**
   * How much bigger a click's swell is than one the pointer leaves.
   * @default 1.6
   */
  clickStrength?: number;
  /**
   * How bright the shine on the shoulders of a fold is.
   * @default 0.5
   */
  glint?: number;
  /**
   * The colour of that shine: a theme colour, such as "chart-4", or any CSS colour.
   * @default "chart-4"
   */
  glintColor?: ColorToken | CssColor;
  /**
   * The colour of the water inside a swell.
   * @default "chart-2"
   */
  tint?: ColorToken | CssColor;
  /**
   * How much of that colour the water has.
   * @default 0.25
   */
  tintAmount?: number;
  /**
   * How many blocks it is cut into across.
   * @default 15
   */
  cells?: number;
  /**
   * How far round the pointer it reaches.
   * @default 1
   */
  pointerSize?: number;
  /**
   * The blocks follow the pointer, are pushed away from it, or turn round it.
   * @default "drag"
   */
  mode?: "drag" | "push" | "swirl";
  /**
   * Melts the steps between blocks into a smooth bend: 0 is sharp steps.
   * @default 0
   */
  softness?: number;
  /**
   * It comes in once: the blocks slide into line, or the letters bend into place.
   * @default true
   */
  entrance?: boolean;
  /**
   * How far a fast pointer tears the edges.
   * @default 1
   */
  sensitivity?: number;
  /**
   * How fine the torn fringe is.
   * @default 0.6
   */
  detail?: number;
  /**
   * How big the bites in the edge are, in px.
   * @default 90
   */
  patternSize?: number;
  /**
   * How fast the fringe creeps.
   * @default 0.4
   */
  flow?: number;
  /**
   * How much of the edge stays torn at rest.
   * @default 0.3
   */
  fray?: number;
  /**
   * Another number gives other tears.
   * @default 7
   */
  seed?: number;
  /**
   * Torn pieces stay on the card, or fly out over the page round it.
   * @default "card"
   */
  reach?: "card" | "page";
  /**
   * How far the card drifts toward the pointer.
   * @default 0.5
   */
  travel?: number;
  /**
   * How far the card tips toward the pointer.
   * @default 0.5
   */
  tilt?: number;
  /**
   * The card's corners, in px.
   * @default 12
   */
  radius?: number;
  /**
   * The glass under the pointer swells the letters, draws them in, or turns them.
   * @default "bulge"
   */
  lens?: "bulge" | "pinch" | "swirl";
  /**
   * How wide the glass is, in px.
   * @default 140
   */
  bendSize?: number;
  /**
   * How far the letters bend by themselves at rest.
   * @default 0.3
   */
  warp?: number;
  /**
   * How long that slow bend is, in px.
   * @default 160
   */
  warpSize?: number;
  /**
   * How fast the letters breathe.
   * @default 1
   */
  speed?: number;
  /**
   * How brightly the glass lights the letters' edges.
   * @default 0.5
   */
  edgeLight?: number;
  /**
   * The colour of the words.
   * @default "foreground"
   */
  color?: ColorToken | CssColor;
  /**
   * Holds it where it is.
   * @default false
   */
  paused?: boolean;
}

/** What the drawing reads, with every prop filled in. */
export type ImageRippleLook = Required<
  Omit<
    ImageRippleProps,
    Exclude<keyof ComponentProps<"div">, "style"> | "preset" | "alt" | "as" | "paused" | "color"
  >
> & { color: string };

export const imageRippleDefaults: ImageRippleLook = {
  target: "image",
  src: "",
  text: "Monsoon",
  style: "ripple",
  strength: 1,
  recovery: 1,
  fringe: 0.3,
  idle: 0.2,
  trigger: "hover",
  clickEffect: true,
  grayscale: false,
  quality: "medium",
  brushSize: 90,
  swirl: 0.5,
  rings: 2,
  spread: 2.4,
  trailGap: 56,
  clickStrength: 1.6,
  glint: 0.5,
  glintColor: "chart-4",
  tint: "chart-2",
  tintAmount: 0.25,
  cells: 15,
  pointerSize: 1,
  mode: "drag",
  softness: 0,
  entrance: true,
  sensitivity: 1,
  detail: 0.6,
  patternSize: 90,
  flow: 0.4,
  fray: 0.3,
  seed: 7,
  reach: "card",
  travel: 0.5,
  tilt: 0.5,
  radius: 12,
  lens: "bulge",
  bendSize: 140,
  warp: 0.3,
  warpSize: 160,
  speed: 1,
  edgeLight: 0.5,
  color: "foreground",
};

/** The least and the most of each number that isn't a share from 0 to 1. */
export const imageRippleLimits: Readonly<Record<string, readonly [number, number]>> = {
  strength: [0, 2],
  recovery: [0.3, 3],
  brushSize: [30, 240],
  rings: [1, 4],
  spread: [1, 4],
  trailGap: [16, 160],
  clickStrength: [0.5, 3],
  cells: [4, 40],
  pointerSize: [0.2, 3],
  sensitivity: [0, 2],
  patternSize: [20, 240],
  flow: [0, 2],
  seed: [1, 999],
  travel: [0, 2],
  tilt: [0, 2],
  radius: [0, 48],
  bendSize: [40, 400],
  warpSize: [40, 400],
  speed: [0, 3],
};
