import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

export const posterTwistStyles = tv({
  slots: {
    root: "relative isolate block touch-pan-y select-none overflow-hidden outline-none focus-visible:shadow-focus-ring",
    // The real posters: flat in a column, the one on show in the middle. While the drawing runs
    // they stay in the page for screen readers, under it. Held still, the column jumps to the
    // next poster rather than sliding to it.
    column:
      "absolute start-1/2 top-1/2 m-0 flex w-(--poster-width) max-w-full max-sm:w-full -translate-x-1/2 list-none flex-col gap-(--poster-gap) p-0 transition-transform duration-slow ease-out rtl:translate-x-1/2 group-data-[drawn]/posters:opacity-0 group-data-[still]/posters:transition-none motion-reduce:transition-none",
    poster: "block h-(--poster-height) w-full shrink-0 rounded-(--poster-radius) object-cover",
    layer: "pointer-events-none absolute inset-0",
    canvas: "block size-full select-none",
    controls: "absolute end-3 bottom-3 z-1 flex gap-2",
    turn: "bg-surface",
    status: "sr-only",
  },
});

/** One poster of the column. */
export interface PosterItem {
  /** The image's address. An image from another site twists only if that site allows it. */
  src: string;
  /** What it shows, for people who can't see it. */
  alt: string;
}

export interface PosterTwistProps extends Omit<ComponentProps<"section">, "children" | "onSelect"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "cinema-hall"
   */
  preset?: "cinema-hall" | "temple-scroll" | "kite-festival";
  /** The posters, in order. After the last comes the first. */
  items: readonly PosterItem[];
  /** What the column is, for screen readers. */
  label?: string;
  /**
   * How far a poster winds as it comes and goes, 0 to 1.
   * @default 0.6
   */
  twist?: number;
  /**
   * The space between posters, in px.
   * @default 24
   */
  gap?: number;
  /**
   * A poster's width, in px. Under 640 px the column is as wide as the screen.
   * @default 320
   */
  width?: number;
  /**
   * A poster's height, in px.
   * @default 400
   */
  height?: number;
  /**
   * A poster's corners, in px.
   * @default 0
   */
  radius?: number;
  /**
   * How many columns stand side by side, 1 to 4.
   * @default 1
   */
  columns?: number;
  /**
   * The space between columns, in px.
   * @default 40
   */
  columnGap?: number;
  /**
   * Every other column runs the other way.
   * @default true
   */
  alternate?: boolean;
  /**
   * The most a poster turns, in degrees, at a twist of 1.
   * @default 180
   */
  turn?: number;
  /**
   * The line a poster winds round: upright, level or slanted.
   * @default "upright"
   */
  axis?: "upright" | "level" | "slanted";
  /**
   * How far away the eye is, in px: nearer looks deeper.
   * @default 1200
   */
  perspective?: number;
  /**
   * How far the posters lean back while the column moves fast.
   * @default 0
   */
  lean?: number;
  /**
   * How much darker a side is as it turns away.
   * @default 0.5
   */
  shading?: number;
  /**
   * How much the posters fade toward the ends of the column.
   * @default 0
   */
  fade?: number;
  /**
   * How long the column runs on after a flick, 0 to 1.
   * @default 0.5
   */
  glide?: number;
  /**
   * How fast the column drifts by itself, with a button to pause it. 0 stands still.
   * @default 0
   */
  speed?: number;
  /**
   * The column follows a drag.
   * @default true
   */
  drag?: boolean;
  /**
   * How far the column moves for each px the page scrolls. 0 is off.
   * @default 1
   */
  pageScroll?: number;
  /** Called with a poster's number when it is clicked, or Enter is pressed. */
  onSelect?: (index: number) => void;
  /**
   * Holds it where it is.
   * @default false
   */
  paused?: boolean;
}

/** What the drawing reads, with every prop filled in. */
export interface PosterTwistLook {
  twist: number;
  gap: number;
  width: number;
  height: number;
  radius: number;
  columns: number;
  columnGap: number;
  alternate: boolean;
  turn: number;
  axis: "upright" | "level" | "slanted";
  perspective: number;
  lean: number;
  shading: number;
  fade: number;
  glide: number;
  speed: number;
  drag: boolean;
  pageScroll: number;
  count: number;
  paused: boolean;
}
