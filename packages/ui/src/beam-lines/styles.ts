import type { ComponentProps, RefObject } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

/**
 * One light's trip along its line, then rest until the next. The strokes of one light have tails
 * of different lengths and share a head, so it thins out behind. An arc shows one of its four
 * forms at a time.
 */
export const beamKeyframes = [
  "@keyframes kolam-beam{from{stroke-dashoffset:calc(var(--k-tail)*1px)}",
  "62%,to{stroke-dashoffset:calc((var(--k-tail) - 1.34)*1px)}}",
  "@keyframes kolam-beam-arc{from{opacity:1}25%,to{opacity:0}}",
].join("");

export const beamLinesStyles = tv({
  slots: {
    root: "group/beam relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    svg: "absolute inset-0 size-full overflow-visible fill-none",
    light: [
      // The dash starts past the line's end, so nothing of it shows between two lights.
      "[stroke-dasharray:calc(var(--k-tail)*1px)_4px]",
      // The still frame: the light part of the way along.
      "[stroke-dashoffset:calc((var(--k-tail)-0.6)*1px)]",
      "animate-[kolam-beam_var(--k-every)_var(--ease-in-out)_infinite] [animation-delay:calc(var(--k-every)*var(--k-ahead))]",
      "group-data-paused/beam:[animation-play-state:paused]",
      "group-data-still/beam:animate-none motion-reduce:animate-none",
    ],
    arc: [
      "opacity-0 first-of-type:opacity-100",
      "animate-[kolam-beam-arc_var(--k-flicker)_step-end_infinite] [animation-delay:calc(var(--k-flicker)*var(--k-ahead))]",
      "group-data-paused/beam:[animation-play-state:paused]",
      "group-data-still/beam:animate-none motion-reduce:animate-none",
    ],
  },
});

/**
 * The strokes of one light: how long each tail is, as a share of the line, its width, as a
 * multiple of `width`, and its opacity.
 */
export const beamTails = {
  shafts: [
    [0.34, 1, 0.12],
    [0.28, 1, 0.14],
    [0.22, 1.8, 0.12],
    [0.16, 1, 0.25],
    [0.1, 1.8, 0.2],
    [0.06, 1, 0.9],
  ],
  laser: [
    [0.22, 2.4, 0.22],
    [0.12, 1, 0.9],
  ],
} as const;

/** The strokes of a line that stays lit: a soft edge and a bright middle. */
export const beamCore = {
  laser: [
    [3, 0.16],
    [0.5, 0.85],
  ],
  arcs: [
    [3, 0.18],
    [0.75, 0.95],
  ],
} as const;

/** Seconds of a loop each light takes at speed 1: every 3 s with the theme's own loop. */
export const beamLoops = 1.875;

/**
 * How many times the arcs' four forms go round faster than a loop: never past three changes a
 * second, whatever the speed.
 */
export const beamFlicker = (speed: number): number => Math.min(1.2, speed);

/** Where in its trip line `index` starts, 0 to 1, so the lights don't leave together. */
export const beamAhead = (index: number): number => (index * 0.382) % 1;

/** The mix the laser's moving light takes: its colour with a little of the text's. */
export const beamBright = 35;

// Where a beam runs: from the edge of one box to the edge of the other.

/** A box in px: its middle and its size. */
export interface BeamEnd {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A place in px. */
type Place = readonly [x: number, y: number];

/** A line as SVG path data, and the four jagged forms an arc along it takes. */
export interface Beam {
  path: string;
  arcs: string[];
}

const round = (value: number) => Math.round(value * 10) / 10;

/** Where the way from a box's middle towards `to` leaves the box. */
const edge = ({ x, y, width, height }: BeamEnd, to: Place): Place => {
  const [dx, dy] = [to[0] - x, to[1] - y];
  const reach = Math.min(1, width / 2 / Math.abs(dx || 1e-6), height / 2 / Math.abs(dy || 1e-6));
  return [x + dx * reach, y + dy * reach];
};

/** A share from -1 to 1, the same on every render. */
const jag = (seed: number) => {
  const wave = Math.sin(seed * 127.1) * 43758.5453;
  return (wave - Math.floor(wave)) * 2 - 1;
};

/** The line from one box to another, arched upwards by `curve`. `seed` sets its arcs apart. */
export const beamBetween = (from: BeamEnd, to: BeamEnd, curve: number, seed: number): Beam => {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  // Upwards, whichever end it starts from.
  const arch = (dx < 0 ? -0.5 : 0.5) * curve;
  const bend: Place = [(from.x + to.x) / 2 + dy * arch, (from.y + to.y) / 2 - dx * arch];
  const [start, end] = [edge(from, bend), edge(to, bend)];
  const [x1, y1] = start;
  const [x2, y2] = end;
  const long = Math.hypot(x2 - x1, y2 - y1);
  const at = (t: number): Place => [
    (1 - t) ** 2 * x1 + 2 * t * (1 - t) * bend[0] + t ** 2 * x2,
    (1 - t) ** 2 * y1 + 2 * t * (1 - t) * bend[1] + t ** 2 * y2,
  ];
  const steps = Math.max(5, Math.round(long / 22));
  const side = [-(y2 - y1) / (long || 1), (x2 - x1) / (long || 1)] as const;
  const arcs = [0, 1, 2, 3].map((form) =>
    Array.from({ length: steps + 1 }, (_, step) => {
      const t = step / steps;
      const [x, y] = at(t);
      // Free in the middle, held at both ends.
      const away =
        jag(seed * 97 + form * 31 + step + 1) *
        Math.min(12, long * 0.06) *
        Math.sin(Math.PI * t) ** 0.5;
      return `${step ? "L" : "M"}${round(x + side[0] * away)} ${round(y + side[1] * away)}`;
    }).join(""),
  );
  return {
    path: `M${round(x1)} ${round(y1)}Q${round(bend[0])} ${round(bend[1])} ${round(x2)} ${round(y2)}`,
    arcs,
  };
};

export interface BeamLinesProps extends Omit<ComponentProps<"div">, "color" | "style"> {
  /**
   * The elements to join, two refs to a line. Both ends sit inside the box, and the line follows
   * them when they move or change size.
   */
  pairs: readonly (readonly [RefObject<Element | null>, RefObject<Element | null>])[];
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "silk-thread"
   */
  preset?: "silk-thread" | "temple-laser" | "monsoon-lightning" | "festival-wires";
  /** A soft light along a quiet line, a thin bright line, or arcs that jump between the ends. */
  style?: "shafts" | "laser" | "arcs";
  /** How far the lines bend: 0 straight, 1 a wide arch. */
  curve?: number;
  /** How thick the light is, in px: 1 to 6. */
  width?: number;
  /** The light's colour: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The colour of the line under the light: a theme colour, or any CSS colour. */
  lineColor?: "border" | "faint-foreground" | "muted-foreground" | ColorToken | CssColor;
  /** How often a light leaves: at 1, every 3 seconds. 0.5 to 2. */
  speed?: number;
  /** Sends the light from the second element of each pair to the first. */
  reverse?: boolean;
  /** How far the lines are softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the lines take to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}
