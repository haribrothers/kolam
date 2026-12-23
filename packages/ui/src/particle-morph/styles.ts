import type { ComponentProps, ReactElement } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const particleMorphStyles = tv({
  slots: {
    root: "flex w-full flex-col items-center gap-4",
    stage:
      "relative isolate aspect-4/3 w-full select-none overflow-hidden rounded-card outline-none focus-visible:shadow-focus-ring",
    canvas: "absolute inset-0",
    // The finished shape in one colour, until there is a script to draw it in dots.
    plain:
      "absolute inset-[7%] flex items-center justify-center text-center font-semibold text-7xl [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]",
    still: "absolute inset-0 size-full",
    controls: "flex flex-wrap items-center justify-center gap-3",
  },
  variants: {
    live: { true: { stage: "touch-pan-y cursor-pointer" } },
    ready: { true: { still: "invisible" }, false: { canvas: "invisible" } },
  },
});

/** The settings that change how the particles look and move. */
export interface ParticleLook {
  count: number;
  intro: "gather" | "powder" | "swirl" | "sweep" | "none";
  duration: number;
  stagger: number;
  mark: "pulli" | "square" | "stroke";
  size: number;
  density: number;
  repelRadius: number;
  repel: number;
  burst: number;
  drift: number;
  depth: number;
  glow: boolean;
  color: ColorToken | CssColor;
  highlightColor: ColorToken | CssColor;
  blend: "motion" | "across";
  autoplay: number;
}

export const particleDefaults: ParticleLook = {
  count: 4000,
  intro: "gather",
  duration: 1.4,
  stagger: 0.5,
  mark: "pulli",
  size: 2,
  density: 4,
  repelRadius: 96,
  repel: 50,
  burst: 1,
  drift: 0.6,
  depth: 0.4,
  glow: false,
  color: "foreground",
  highlightColor: "accent",
  blend: "motion",
  autoplay: 0,
};

/** The least and the most of each number that isn't from 0 to 1. */
export const particleLimits = {
  count: [200, 12000],
  duration: [0.2, 6],
  stagger: [0, 3],
  size: [1, 5],
  density: [2, 8],
  repelRadius: [0, 240],
  repel: [0, 100],
  burst: [0, 2],
  drift: [0, 3],
  autoplay: [0, 60],
} as const;

/** A shape: an SVG element, its markup, or the address of a picture with a clear background. */
export type ParticleShape = string | ReactElement;

export interface ParticleMorphProps
  extends Omit<ComponentProps<"div">, "children" | "color">,
    Partial<ParticleLook> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "lotus-to-lamp"
   */
  preset?: "lotus-to-lamp" | "powder-word" | "ember-word" | "woven-strokes";
  /** What it shows, for screen readers. A word is its own label. */
  label?: string;
  /**
   * What the particles make: a shape, or the short word in `text`.
   * @default "shape"
   */
  source?: "shape" | "text";
  /** The shape. An SVG element, its markup, or the address of a picture with a clear background. */
  shape?: ParticleShape;
  /** Several shapes to go between, in place of `shape`. By default a lotus and an oil lamp. */
  shapes?: readonly ParticleShape[];
  /**
   * The word, for `source="text"`. Short ones read best.
   * @default "Kolam"
   */
  text?: string;
  /** Which of `shapes` shows, from 0. Without it the item keeps count itself. */
  active?: number;
  /** Called when a step, by itself or with the button, goes to another shape. */
  onActiveChange?: (active: number) => void;
  /**
   * How many particles there are: half as many where the pointer is a finger.
   * @default 4000
   */
  count?: number;
  /**
   * How they first arrive: out of a cloud, falling as powder, swirling in, put down behind a
   * moving line, or already there.
   * @default "gather"
   */
  intro?: "gather" | "powder" | "swirl" | "sweep" | "none";
  /**
   * How long each one travels, in seconds.
   * @default 1.4
   */
  duration?: number;
  /**
   * How long the last one waits before it sets off, in seconds.
   * @default 0.5
   */
  stagger?: number;
  /**
   * What each particle is: a dot, a square, or a short stroke that lies along the shape.
   * @default "pulli"
   */
  mark?: "pulli" | "square" | "stroke";
  /**
   * How large each one is, in px.
   * @default 2
   */
  size?: number;
  /**
   * How far apart the dots of a word are, in px. They move apart where `count` is too low for it.
   * @default 4
   */
  density?: number;
  /**
   * How far from the pointer they part, in px.
   * @default 96
   */
  repelRadius?: number;
  /**
   * How hard the pointer pushes them.
   * @default 50
   */
  repel?: number;
  /**
   * How hard a click bursts them outward.
   * @default 1
   */
  burst?: number;
  /**
   * How far they wander at rest, in px.
   * @default 0.6
   */
  drift?: number;
  /**
   * How much nearer some are than others, which shows in their size and as they travel.
   * @default 0.4
   */
  depth?: number;
  /**
   * Gives each one a soft light round it.
   * @default false
   */
  glow?: boolean;
  /**
   * Their colour: a theme token or any CSS colour.
   * @default "foreground"
   */
  color?: ColorToken | CssColor;
  /**
   * The colour of one in six, and of those the pointer moves.
   * @default "accent"
   */
  highlightColor?: ColorToken | CssColor;
  /**
   * How the two colours meet: by movement, or from one side of the shape to the other.
   * @default "motion"
   */
  blend?: "motion" | "across";
  /**
   * Seconds each of `shapes` stays before the next. 0 is off.
   * @default 0
   */
  autoplay?: number;
}
