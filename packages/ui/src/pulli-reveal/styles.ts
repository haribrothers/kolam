import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const pulliRevealStyles = tv({
  slots: {
    root: "relative isolate block overflow-hidden rounded-card outline-none focus-visible:shadow-focus-ring",
    image: "block size-full object-cover",
    // The image the reveal ends on. Without a drawing it takes the first one's place at once.
    swap: "absolute inset-0 block size-full object-cover data-[waiting]:opacity-0",
    canvas:
      "select-none pointer-events-none absolute inset-0 block size-full opacity-0 transition-opacity duration-(--duration-slow) ease-(--ease-standard) data-[drawn]:opacity-100 motion-reduce:transition-none",
    chip: "pointer-events-none absolute start-3 bottom-3 flex items-center gap-2 rounded-badge bg-background px-2.5 py-1 font-medium text-foreground text-xs opacity-0 transition-opacity duration-(--duration-slow) ease-(--ease-standard) data-[shown]:opacity-100",
    light:
      "size-1.5 rounded-full bg-muted-foreground transition-colors duration-(--duration-slow) data-[stage=ready]:bg-success data-[stage=rendering]:bg-accent",
  },
});

export interface PulliRevealProps extends Omit<ComponentProps<"div">, "children" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "threshold-dots"
   */
  preset?:
    | "threshold-dots"
    | "film-poster"
    | "rice-flour"
    | "mosaic-floor"
    | "monsoon-glass"
    | "slow-kiln";
  /** The image's address. An image from another site is drawn over only if that site allows it. */
  src: string;
  /** What the image shows, for people who can't see it. Use "" for a decorative one. */
  alt: string;
  /**
   * What the image comes from: dots, a fine dither, squares, a blur, or the stages of a picture
   * being made.
   * @default "pulli"
   */
  effect?: "pulli" | "stipple" | "pixel" | "blur" | "stages";
  /**
   * What shows it: the pointer, in a circle round it; hover, all of it; or scrolling it to the
   * middle of the screen. The squares and the stages always run over all of it.
   * @default "pointer"
   */
  trigger?: "pointer" | "hover" | "scroll";
  /**
   * The reveal ends on a second image, `swapSrc`.
   * @default false
   */
  swap?: boolean;
  /** The second image's address. */
  swapSrc?: string;
  /**
   * What the second image shows.
   * @default ""
   */
  swapAlt?: string;
  /**
   * How far round the pointer the image shows, in px.
   * @default 120
   */
  radius?: number;
  /**
   * How far apart the dots are, in px. The dither is finer and the squares are larger in step.
   * @default 6
   */
  cell?: number;
  /**
   * How far the screen of dots is turned, in degrees.
   * @default 45
   */
  angle?: number;
  /**
   * Prints the dots in one ink, or in four.
   * @default "mono"
   */
  mode?: "mono" | "four-ink";
  /**
   * How softly the circle round the pointer ends: 0 is a hard edge.
   * @default 0.6
   */
  softness?: number;
  /**
   * How long the image takes to go back after the pointer leaves, in seconds.
   * @default 1.2
   */
  linger?: number;
  /**
   * Prints the light parts instead of the dark ones.
   * @default false
   */
  invert?: boolean;
  /**
   * The colour of the dots: a theme colour, such as "accent", or any CSS colour.
   * @default "foreground"
   */
  ink?: ColorToken | CssColor;
  /**
   * The colour they are printed on.
   * @default "background"
   */
  paper?: ColorToken | CssColor | "background";
  /**
   * Where the squares start: where the pointer came in, at random, at the start side or in the
   * middle.
   * @default "pointer"
   */
  from?: "pointer" | "random" | "start" | "centre";
  /**
   * How far each square springs past its size.
   * @default 0.3
   */
  bounce?: number;
  /**
   * The words of the status line in stages.
   * @default ["Queued", "Rendering", "Ready"]
   */
  stageLabels?: readonly [queued: string, rendering: string, ready: string];
  /**
   * Its name for screen readers where it takes focus.
   * @default "Image reveal"
   */
  label?: string;
}

/** What the drawing reads, with every prop filled in. */
export type PulliRevealLook = Required<
  Pick<
    PulliRevealProps,
    | "effect"
    | "trigger"
    | "radius"
    | "cell"
    | "angle"
    | "mode"
    | "softness"
    | "linger"
    | "invert"
    | "ink"
    | "paper"
    | "from"
    | "bounce"
  >
>;

export const pulliRevealDefaults: PulliRevealLook = {
  effect: "pulli",
  trigger: "pointer",
  radius: 120,
  cell: 6,
  angle: 45,
  mode: "mono",
  softness: 0.6,
  linger: 1.2,
  invert: false,
  ink: "foreground",
  paper: "background",
  from: "pointer",
  bounce: 0.3,
};

/** The least and the most of each number that isn't a share from 0 to 1. */
export const pulliRevealLimits: Readonly<Record<string, readonly [number, number]>> = {
  radius: [30, 400],
  cell: [3, 24],
  angle: [0, 90],
  linger: [0, 5],
};
