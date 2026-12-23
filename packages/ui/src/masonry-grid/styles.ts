import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

export const masonryGridStyles = tv({
  slots: {
    // Every size and place is a share of its width, so the grid is right before any script runs.
    root: "w-full [container-type:inline-size]",
    list: "group/grid relative isolate m-0 list-none p-0",
    place: "absolute",
    // What enters and what dims; the picture itself is what grows into the dialog.
    rise: "size-full [container-type:inline-size] transition-[opacity,translate] duration-(--duration-base) ease-standard motion-reduce:transition-none",
    tile: [
      "group/tile relative m-0 block size-full overflow-hidden border-0 bg-muted p-0 text-start outline-none",
      "transition-shadow duration-(--duration-base) ease-standard focus-visible:shadow-focus-ring motion-reduce:transition-none",
    ],
    picture: "pointer-events-none block size-full object-cover",
    caption: [
      "pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-0.5 bg-gradient-to-t from-media-ground/90 via-60% via-media-ground/60 to-transparent px-3 pt-10 pb-3 text-(--media-foreground)",
      "transition-[opacity,translate] duration-(--duration-base) ease-standard motion-reduce:transition-none",
    ],
    title: "line-clamp-2 font-medium text-sm leading-snug @max-[10rem]:text-xs",
    // A narrow tile has room for the title alone; the dialog shows both.
    text: "text-xs opacity-90 @max-[10rem]:sr-only",
    window: "h-[min(88dvh,46rem)] max-w-240 gap-0 overflow-clip p-0 [--dialog-enter-scale:1]",
    view: "flex min-h-0 flex-1 touch-pan-y flex-col",
    bar: "flex shrink-0 items-center gap-1 py-2 ps-5 pe-2",
    heading: "me-auto flex min-w-0 flex-col",
    name: "truncate font-semibold text-foreground text-sm",
    count: "text-muted-foreground text-xs tabular-nums",
    stage: "grid min-h-0 flex-1 place-items-center p-5 pt-1 [container-type:size]",
    // As large as fits, in its own shape.
    frame:
      "relative overflow-hidden rounded-lg bg-muted aspect-(--tile-aspect) w-[min(100cqw,100cqh*var(--tile-aspect))]",
    shown: "absolute inset-0 block size-full object-cover",
    note: "shrink-0 px-5 pb-4 text-muted-foreground text-sm",
  },
  variants: {
    openOnClick: { true: { tile: "cursor-pointer" } },
    hover: {
      zoom: {
        picture:
          "transition-[scale] duration-(--duration-slower) ease-standard group-hover/tile:scale-106 group-focus-visible/tile:scale-106 motion-reduce:transition-none",
      },
      lift: {
        rise: "has-[[data-tile]:hover]:-translate-y-1.5 has-[[data-tile]:focus-visible]:-translate-y-1.5",
        tile: "hover:shadow-overlay",
      },
      "dim-others": {
        rise: "group-has-[[data-tile]:focus-visible]/grid:opacity-35 group-has-[[data-tile]:hover]/grid:opacity-35 has-[[data-tile]:focus-visible]:opacity-100! has-[[data-tile]:hover]:opacity-100!",
      },
      none: {},
    },
    captions: {
      always: {},
      // A finger can't hover, so it always sees them.
      hover: {
        caption:
          "translate-y-2 opacity-0 group-hover/tile:translate-y-0 group-hover/tile:opacity-100 group-focus-visible/tile:translate-y-0 group-focus-visible/tile:opacity-100 pointer-coarse:translate-y-0 pointer-coarse:opacity-100",
      },
      none: { caption: "sr-only" },
    },
    waiting: { true: { rise: "opacity-0" } },
    still: {
      true: { rise: "transition-none", picture: "transition-none", caption: "transition-none" },
    },
  },
});

/** One picture of the grid. */
export interface MasonryGridItem {
  /** The picture's address. */
  src: string;
  /** What the picture shows, for people who can't see it. */
  alt: string;
  /** Its width over its height, such as 1.5 for a wide one. A square where it has none. */
  aspect?: number;
  /** The caption's title. */
  title?: string;
  /** A line under the title. */
  text?: string;
  /** A larger file for the dialog. */
  full?: string;
  /** Tells two items with the same picture apart when the list changes. */
  id?: string;
}

export interface MasonryGridProps
  extends Omit<ComponentProps<"div">, "children" | "onChange" | "defaultValue"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "print-room"
   */
  preset?: "print-room" | "shutter-fall" | "market-day" | "courtyard-bloom" | "side-streets";
  /** The pictures, in reading order. Pass a shorter or reordered list to filter or sort. */
  items: readonly MasonryGridItem[];
  /** What the pictures are, for screen readers. */
  label?: string;
  /**
   * How many columns there are, 2 to 5. Tiles never get narrower than 64 px, so a small screen may show
   * fewer.
   * @default 3
   */
  columns?: number;
  /**
   * The space between tiles, in px.
   * @default 12
   */
  gap?: number;
  /**
   * The corners of a tile, in px.
   * @default 12
   */
  radius?: number;
  /**
   * Where tiles come from as they enter.
   * @default "below"
   */
  enterFrom?: "below" | "above" | "sides" | "centre" | "random";
  /**
   * What a tile does under the pointer or with focus.
   * @default "zoom"
   */
  hover?: "zoom" | "lift" | "dim-others" | "none";
  /**
   * When captions show. Screen readers always have them, and touch screens show `hover` ones.
   * @default "hover"
   */
  captions?: "hover" | "always" | "none";
  /**
   * A tile opens in a dialog with Previous, Next and Close. Off, the tiles are plain pictures.
   * @default true
   */
  openOnClick?: boolean;
}
