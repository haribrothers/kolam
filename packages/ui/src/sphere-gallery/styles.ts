import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const sphereGalleryStyles = tv({
  slots: {
    // As tall as the box it is put in, or the height its class names give it.
    root: "relative isolate flex h-140 w-full flex-col items-center gap-4",
    stage:
      "group/stage relative min-h-48 w-full flex-1 overflow-hidden rounded-surface bg-(--sphere-fade) [container-type:size]",
    // The 3D drawing, and the still picture that stands in for it.
    layer: "absolute inset-0 transition-opacity duration-(--duration-slow) ease-standard",
    still: "absolute inset-0 overflow-hidden",
    tile: "absolute top-1/2 left-1/2 overflow-hidden bg-(--sphere-fade)",
    picture: "pointer-events-none block size-full object-cover",
    // Over the drawing, so the tiles go into the page and are never cut off.
    edge: "pointer-events-none absolute inset-0",
    // Stands on the tile in front, which the drawing shows: what focus and the dialog need.
    front:
      "absolute top-0 left-0 cursor-[inherit] border-0 bg-transparent p-0 outline-none focus-visible:shadow-focus-ring",
    // The same picture, seen only while it grows into the dialog.
    twin: "pointer-events-none absolute inset-0 overflow-hidden opacity-0",
    list: "sr-only",
    // The menu's words and its link, around the tile in front.
    menu: "pointer-events-none absolute inset-0 grid text-foreground",
    words: "min-w-0 transition-[opacity,translate,filter] duration-(--duration-slow) ease-standard",
    title: "m-0 text-balance font-semibold leading-[1.02] tracking-tight wrap-break-word",
    text: "m-0 text-pretty",
    link: [
      "pointer-events-auto absolute top-[calc(50%+var(--sphere-tile)/2)] left-1/2 grid size-14 -translate-1/2 place-items-center rounded-full border border-border bg-background text-foreground shadow-overlay outline-none",
      "transition-[opacity,scale,background-color,color] duration-(--duration-base) ease-standard hover:bg-accent hover:text-accent-foreground focus-visible:shadow-focus-ring",
    ],
    // The dialog.
    window: "h-[min(88dvh,46rem)] max-w-240 gap-0 overflow-clip p-0 [--dialog-enter-scale:1]",
    view: "flex min-h-0 flex-1 touch-pan-y flex-col",
    bar: "flex shrink-0 items-center gap-1 py-2 ps-5 pe-2",
    heading: "me-auto flex min-w-0 flex-col",
    name: "truncate font-semibold text-foreground text-sm",
    count: "text-muted-foreground text-xs tabular-nums",
    room: "grid min-h-0 flex-1 place-items-center p-5 pt-1 [container-type:size]",
    frame:
      "relative overflow-hidden rounded-lg bg-muted aspect-(--tile-aspect) w-[min(100cqw,100cqh*var(--tile-aspect))]",
    shown: "absolute inset-0 block size-full object-cover",
    note: "m-0 shrink-0 px-5 pb-4 text-muted-foreground text-sm",
  },
  variants: {
    mono: { true: { picture: "grayscale" } },
    // The view is still moving: the words wait until a tile has landed.
    settled: {
      true: {},
      false: {
        words: "translate-y-2 opacity-0 blur-[6px] duration-(--duration-fast)",
        link: "scale-50 opacity-0 focus-visible:scale-100 focus-visible:opacity-100",
      },
    },
    // The words stand at both sides of the tile in front, or over and under it.
    beside: {
      true: {
        menu: "grid-cols-[1fr_var(--sphere-tile)_1fr] items-center px-5 gap-x-[calc(var(--sphere-side)*0.1)]",
        title: "text-end text-[clamp(1.25rem,calc(var(--sphere-side)*0.17),4.75rem)]",
        text: "max-w-72 text-[clamp(0.875rem,calc(var(--sphere-side)*0.055),1.125rem)] leading-relaxed",
      },
      false: {
        menu: "grid-rows-[1fr_var(--sphere-tile)_1fr] justify-items-center px-5 text-center",
        title: "self-center text-[clamp(1.5rem,min(9cqw,8cqh),2.75rem)]",
        text: "max-w-80 pt-9 text-sm leading-snug",
      },
    },
    still: { true: { layer: "hidden", words: "transition-none", link: "transition-none" } },
  },
});

/** One picture, or one link of the menu. */
export interface SphereGalleryImage {
  /** The picture's address. A picture from another site has to allow being read (CORS). */
  src: string;
  /** What the picture shows, for people who can't see it. */
  alt: string;
  /** Its name: the dialog's heading, or the link's words in the menu. `alt` where it has none. */
  title?: string;
  /** A sentence about it, under the opened picture or beside the tile in the menu. */
  text?: string;
  /** Where the tile leads in the menu. */
  href?: string;
  /** A larger file for the dialog; `src` where it has none. */
  full?: string;
}

export interface SphereGalleryProps
  extends Omit<ComponentProps<"section">, "children" | "onChange" | "draggable"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "courtyard-dome"
   */
  preset?: "courtyard-dome" | "night-gallery" | "round-tiles" | "lamp-menu";
  /** The pictures, in order. They come round again until the sphere is full. */
  images: readonly SphereGalleryImage[];
  /** What the pictures are, for screen readers. */
  label?: string;
  /**
   * Pictures around the viewer that open in a dialog, or a ball of links that settles on one.
   * @default "gallery"
   */
  mode?: "gallery" | "menu";
  /**
   * How many tiles go once round the dome.
   * @default 32
   */
  columns?: number;
  /**
   * How round a tile is, in percent of its size: 50 is a circle.
   * @default 30
   */
  tileRadius?: number;
  /**
   * The space between tiles, as a share of a tile's place.
   * @default 0.2
   */
  gap?: number;
  /**
   * How large the sphere is for its box. A larger one shows fewer, larger tiles.
   * @default 0.9
   */
  fit?: number;
  /**
   * How far up and down the dome turns, in degrees.
   * @default 8
   */
  pitchLimit?: number;
  /**
   * How long a throw goes on, from 0 (it stops with the hand) to 1 (1.2 seconds).
   * @default 0.7
   */
  inertia?: number;
  /**
   * How far it turns for each px of a drag, times what keeps it under the hand.
   * @default 1
   */
  dragSpeed?: number;
  /**
   * The pictures are black and white.
   * @default false
   */
  mono?: boolean;
  /**
   * How much of the box the tiles fade over at each edge.
   * @default 0.3
   */
  edgeFade?: number;
  /**
   * The colour behind the tiles, which they fade into: a theme colour or one of your own.
   * `media-ground` is the dark the theme puts behind pictures, in the light mode too.
   * @default "background"
   */
  fadeColor?: "background" | "media-ground" | ColorToken | CssColor;
  /**
   * How far the menu's view pulls back while it is dragged.
   * @default 0.8
   */
  pullBack?: number;
  /**
   * How much the menu's tiles stretch along the movement.
   * @default 0.4
   */
  stretch?: number;
  /**
   * How far the tiles around the menu's front tile dim.
   * @default 0.6
   */
  dim?: number;
  /**
   * Seconds between tiles when the menu goes on by itself; 0 is off.
   * @default 0
   */
  autoplay?: number;
  /**
   * How it comes in: its tiles gather from afar, it spins into place, or it is simply there.
   * @default "gather"
   */
  intro?: "gather" | "spin" | "none";
}

/** Where a tile is on the sphere, in radians from what faces the viewer at the start. */
export interface SphereCell {
  /** To the right. */
  yaw: number;
  /** Up. */
  tilt: number;
  /** Which picture it shows. */
  image: number;
}

/** A tile as the viewer sees it. The viewer is at 0, x is to the right, y up and −z ahead. */
export interface SpherePose {
  at: readonly [number, number, number];
  right: readonly [number, number, number];
  up: readonly [number, number, number];
  /** Half its width and half its height. */
  half: readonly [number, number];
  /** How much of its own colour it has, from 0 to 1. */
  show: number;
  /** How much of it is there at all, from 0 to 1. */
  seen: number;
}

/** What the component and its drawing both hold, for what changes with every frame. */
export interface SphereView {
  cells: readonly SphereCell[];
  /** Half a tile's place, in radians. */
  half: number;
  /** The way it faces. */
  readonly yaw: number;
  readonly tilt: number;
  /** How far the viewer stands from the middle, in radii. */
  readonly away: number;
  /** How far 1 radius is drawn at 1 radius from the viewer, in px. */
  focal(width: number, height: number): number;
  pose(cell: SphereCell): SpherePose;
  /** The tile under the pointer, and the one that is in the dialog: −1 is none. */
  hot: number;
  gone: number;
  /** How far round it still has to spin into place, in radians. */
  spin: number;
  /** It has come in, so the menu can show its words. */
  entered: boolean;
  /** How fast it turns, in radians a second. */
  readonly speed: { readonly yaw: number; readonly tilt: number };
  /** Moves it on by a frame. Returns true while it has further to go. */
  move(seconds: number, now: number): boolean;
}

/** The settings its drawing hears of when they change. */
export interface SphereLook {
  sources: readonly string[];
  columns: number;
  radius: number;
  gap: number;
  fit: number;
  mono: boolean;
  fade: string;
  stretch: number;
  intro: "gather" | "spin" | "none";
}
