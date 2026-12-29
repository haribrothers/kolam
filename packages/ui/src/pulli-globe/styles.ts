import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const pulliGlobeStyles = tv({
  slots: {
    root: "relative isolate flex h-140 w-full flex-col items-center gap-4",
    stage: "relative min-h-48 w-full flex-1 select-none overflow-hidden",
    // The 3D drawing, and the still picture that stands in for it.
    layer: "absolute inset-0",
    still: "absolute inset-0 size-full",
    // The ball itself takes the focus and the drag.
    ball: "absolute top-1/2 left-1/2 size-(--globe-size) -translate-1/2 rounded-full outline-none focus-visible:shadow-focus-ring",
    point:
      "absolute top-0 left-0 -m-3.5 size-7 cursor-[inherit] rounded-full border-0 bg-transparent p-0 outline-none focus-visible:shadow-focus-ring pointer-coarse:-m-5.5 pointer-coarse:size-11",
    // It follows its point, so only its own coming and going takes time.
    tag: "pointer-events-none absolute top-0 left-0 z-10",
    card: [
      "flex w-max max-w-56 -translate-x-1/2 translate-y-[calc(-100%-1.125rem)] flex-col gap-0.5 rounded-surface border border-border bg-popover px-3 py-2 text-center text-popover-foreground shadow-overlay",
      "origin-bottom transition-[opacity,scale] duration-(--duration-base) ease-enter motion-reduce:transition-none",
    ],
    name: "font-medium text-sm leading-tight",
    note: "text-muted-foreground text-xs tabular-nums",
    list: "sr-only",
  },
  variants: {
    shown: { true: {}, false: { card: "scale-90 opacity-0" } },
    live: { true: { still: "hidden" }, false: {} },
  },
});

/** A place on the globe. */
export interface PulliGlobePoint {
  /** A name of its own, which arcs and `focus` use. */
  id: string;
  /** Degrees north; south is negative. */
  lat: number;
  /** Degrees east; west is negative. */
  lng: number;
  /** What it is called. A point with a label can be pointed at and focused. */
  label?: string;
  /** A second line in its card, such as a count. */
  note?: string;
}

/** A line from one point to another, by their ids. */
export interface PulliGlobeArc {
  from: string;
  to: string;
}

export interface PulliGlobeProps extends Omit<ComponentProps<"section">, "children" | "draggable"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "trade-winds"
   */
  preset?: "trade-winds" | "night-lamps" | "quiet-world" | "lotus-ports";
  /** The places it marks, 40 at most. */
  points?: readonly PulliGlobePoint[];
  /** What the arcs join, 30 at most. They are drawn one after another, in this order. */
  arcs?: readonly PulliGlobeArc[];
  /** What the globe shows, for screen readers. */
  label: string;
  /** The id of a point to turn to. The globe stays there until it is taken away. */
  focus?: string;
  /**
   * How large a dot is in the middle of the globe, in px. The dots stand closer the smaller they
   * are.
   * @default 2
   */
  dotSize?: number;
  /**
   * How fast it turns by itself.
   * @default "slow"
   */
  speed?: "slow" | "normal" | "still";
  /**
   * How far north the globe is seen from, in degrees.
   * @default 12
   */
  tilt?: number;
  /**
   * Only land is drawn. Off, the sea has fainter dots.
   * @default true
   */
  landOnly?: boolean;
  /**
   * How strong the light along one side is.
   * @default 0.6
   */
  rim?: number;
  /**
   * How much of the far side shows through.
   * @default 0.15
   */
  farSide?: number;
  /**
   * How high the arcs rise, as a share of the globe's radius.
   * @default 0.35
   */
  arcHeight?: number;
  /**
   * How fast the arcs are drawn. Still, they are all there.
   * @default "normal"
   */
  arcSpeed?: "normal" | "slow" | "still";
  /**
   * What marks a point: a dot, a ring or a lotus.
   * @default "pulli"
   */
  pointShape?: "pulli" | "ring" | "lotus";
  /**
   * The colour of the dots: a theme colour or one of your own.
   * @default "foreground"
   */
  dotColor?: ColorToken | CssColor;
  /**
   * The colour of the arcs, the points and the light: a theme colour or one of your own.
   * @default "accent"
   */
  arcColor?: ColorToken | CssColor;
}

/** The settings its drawing hears of when they change. */
export interface GlobeLook {
  /** Longitude and latitude in radians, one pair a point. */
  points: readonly (readonly [number, number])[];
  /** The numbers of the points each arc joins. */
  arcs: readonly (readonly [number, number])[];
  dotSize: number;
  landOnly: boolean;
  rim: number;
  farSide: number;
  arcHeight: number;
  /** Arcs drawn a second; 0 shows them all. */
  arcPace: number;
  shape: "pulli" | "ring" | "lotus";
  dotColor: string;
  arcColor: string;
}

/** What the component and its drawing both hold, for what changes with every frame. */
export interface GlobeView {
  /** The way it faces, in radians. */
  yaw: number;
  tilt: number;
  /** The radius of the ball for a box, in px. */
  radius(width: number, height: number): number;
  /** How far the viewer stands from the middle, in radii. */
  away: number;
  /** The point that is pointed at, −1 for none. */
  active: number;
  /** Moves it on by a frame. Returns true while it has further to go. */
  move(seconds: number, now: number): boolean;
}
