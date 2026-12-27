import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";

export const marqueeWallStyles = tv({
  slots: {
    root: "relative isolate h-120 w-full overflow-hidden",
    // Sizes on the wall are shares of the stage's width and height. What leans it is a camera of its own.
    stage:
      "absolute inset-0 overflow-hidden [container-type:size] [mask-composite:intersect] [perspective:1200px]",
    // Only the tiles take the pointer: the leaning layers they stand on can cross in front of them.
    camera:
      "group/wall pointer-events-none absolute top-1/2 left-1/2 [translate:-50%_-50%] [--wall-side:1] [transform-style:preserve-3d] rtl:[--wall-side:-1] [direction:ltr]",
    // Both ways it is twice as long as what shows; the middle of the first half starts in view.
    slide: "flex w-max [transform-style:preserve-3d] [translate:25%_25%]",
    column: "flex flex-col [transform-style:preserve-3d]",
    row: "absolute top-1/2 left-1/2 flex w-max transition-[translate] duration-(--duration-slow) ease-standard [transform-style:preserve-3d] motion-reduce:transition-none",
    tile: [
      "pointer-events-auto relative block shrink-0 overflow-hidden rounded-(--wall-radius) bg-muted outline-none",
      "transition-[transform,opacity,filter] duration-(--duration-base) ease-standard motion-reduce:transition-none",
      "group-has-[[data-tile]:hover]/wall:opacity-(--wall-dim) group-has-[[data-tile]:focus-visible]/wall:opacity-(--wall-dim)",
      "hover:opacity-100! hover:transform-(--wall-lift) hover:shadow-overlay hover:filter-none focus-visible:opacity-100! focus-visible:transform-(--wall-lift) focus-visible:shadow-focus-ring focus-visible:filter-none",
    ],
    image: "pointer-events-none block size-full object-cover",
    pause: "absolute start-3 bottom-3 z-10",
  },
  variants: {
    greyscale: { true: { tile: "grayscale" } },
    still: { true: { tile: "transition-none" } },
  },
});

/** How many tiles a column passes in `--duration-ambient` at each speed. */
export const marqueeWallSpeeds: Record<NonNullable<MarqueeWallProps["speed"]>, number> = {
  slow: 1.5,
  normal: 3,
  fast: 7,
};

/** One tile of the wall. */
export interface MarqueeWallItem {
  /** The picture's address. */
  src?: string;
  /** What the tile shows, for people who can't see it. */
  alt: string;
  /** Makes the tile a link. */
  href?: string;
  /** Anything else to show in place of the picture. */
  content?: ReactNode;
}

export interface MarqueeWallProps extends Omit<ComponentProps<"div">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "photo-wall"
   */
  preset?: "photo-wall" | "rooftops" | "night-flight" | "old-prints" | "shop-window";
  /** The tiles. They repeat to fill the wall. */
  items: readonly MarqueeWallItem[];
  /** What the tiles are, for screen readers. */
  label?: string;
  /**
   * What the wall does: `drift` past on the diagonal, or `fly` toward you row by row.
   * @default "drift"
   */
  mode?: "drift" | "fly";
  /**
   * How fast it goes.
   * @default "normal"
   */
  speed?: "slow" | "normal" | "fast";
  /**
   * drift: how much the columns' speeds differ, 0 to 1.
   * @default 0.45
   */
  variance?: number;
  /**
   * The wall leans toward the pointer.
   * @default false
   */
  followPointer?: boolean;
  /**
   * How many columns fill the width, 3 to 8. Tiles never get narrower than 120 px, so a phone
   * shows fewer.
   * @default 5
   */
  columns?: number;
  /**
   * The space between tiles, in px.
   * @default 18
   */
  gap?: number;
  /**
   * The corners of a tile, in px.
   * @default 14
   */
  radius?: number;
  /**
   * How far the wall leans back, in degrees.
   * @default 16
   */
  tilt?: number;
  /**
   * How far one side of the wall turns away, in degrees. It turns the other way in right-to-left
   * text.
   * @default -14
   */
  turn?: number;
  /**
   * How far the wall turns like a wheel, in degrees.
   * @default 0
   */
  roll?: number;
  /**
   * How far the tile under the pointer comes out, in px.
   * @default 64
   */
  lift?: number;
  /**
   * How much the other tiles dim meanwhile, 0 to 1.
   * @default 0.35
   */
  dim?: number;
  /**
   * How far the wall's edges fade into the page, 0 to 1.
   * @default 0.6
   */
  edgeFade?: number;
  /**
   * Shows the tiles without colour until the pointer is over them.
   * @default false
   */
  greyscale?: boolean;
}
