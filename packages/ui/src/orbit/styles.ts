import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";
import { focusRing } from "../../system/control";

export const orbitStyles = tv({
  slots: {
    root: "relative isolate flex w-full flex-col items-center gap-3",
    // Sizes inside are shares of its width, so the whole orbit shrinks to fit a phone.
    box: `relative w-full rounded-card [container-type:inline-size] ${focusRing}`,
    path: "pointer-events-none absolute inset-0 size-full overflow-visible text-input",
    centre: "absolute top-1/2 left-1/2 z-[500] -translate-x-1/2 -translate-y-1/2",
    list: "m-0 list-none p-0",
    place: "absolute top-0 left-0 will-change-transform",
    item: [
      "group/item relative grid size-full select-none place-items-center border border-border bg-surface text-foreground no-underline shadow-overlay outline-none",
      "transition-[scale,border-color] duration-(--duration-base) ease-standard motion-reduce:transition-none",
      "focus-visible:shadow-focus-ring",
    ],
    image: "pointer-events-none block size-3/5 object-contain",
    label: [
      "pointer-events-none absolute top-full left-1/2 z-10 mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-control border border-border bg-popover px-2 py-0.5 font-medium text-popover-foreground text-xs opacity-0",
      "transition-opacity duration-(--duration-fast) ease-standard motion-reduce:transition-none",
      "group-hover/item:opacity-100 group-focus-visible/item:opacity-100",
    ],
  },
  variants: {
    drag: { true: { box: "cursor-grab touch-pan-y data-dragging:cursor-grabbing" } },
    shape: { round: { item: "rounded-full" }, square: { item: "rounded-[28%]" } },
    active: { true: { item: "cursor-pointer hover:scale-110 hover:border-input-hover" } },
    still: { true: { item: "transition-none", label: "transition-none" } },
  },
});

/**
 * Paths drawn on a 32 × 32 grid as one closed line round its middle: a sikku line that goes round
 * twice and crosses itself five times, and the outline of an open lotus with eight equal petals.
 */
export const orbitPaths = {
  sikku:
    "M16 2C18.93 2 21.54 4.42 22.53 7.01C23.52 9.6 23.29 11.82 23.82 13.46C24.35 15.1 25.85 16.75 26.57 19.43C27.29 22.11 26.6 25.6 24.23 27.33C21.86 29.05 18.33 28.62 16 27.11C13.67 25.6 12.56 23.66 11.17 22.65C9.77 21.64 7.59 21.18 5.43 19.43C3.28 17.69 1.78 14.46 2.69 11.67C3.59 8.89 6.7 7.16 9.47 7.01C12.24 6.87 14.28 7.78 16 7.78C17.72 7.78 19.76 6.87 22.53 7.01C25.3 7.16 28.41 8.89 29.31 11.67C30.22 14.46 28.72 17.69 26.57 19.43C24.41 21.18 22.23 21.64 20.83 22.65C19.44 23.66 18.33 25.6 16 27.11C13.67 28.62 10.14 29.05 7.77 27.33C5.4 25.6 4.71 22.11 5.43 19.43C6.15 16.75 7.65 15.1 8.18 13.46C8.71 11.82 8.48 9.6 9.47 7.01C10.46 4.42 13.07 2 16 2Z",
  lotus:
    "M13.32 9.53C12.14 6.69 14.03 3.56 16 2C17.97 3.56 19.86 6.69 18.68 9.53C19.86 6.69 23.41 5.81 25.9 6.1C26.19 8.59 25.31 12.14 22.47 13.32C25.31 12.14 28.44 14.03 30 16C28.44 17.97 25.31 19.86 22.47 18.68C25.31 19.86 26.19 23.41 25.9 25.9C23.41 26.19 19.86 25.31 18.68 22.47C19.86 25.31 17.97 28.44 16 30C14.03 28.44 12.14 25.31 13.32 22.47C12.14 25.31 8.59 26.19 6.1 25.9C5.81 23.41 6.69 19.86 9.53 18.68C6.69 19.86 3.56 17.97 2 16C3.56 14.03 6.69 12.14 9.53 13.32C6.69 12.14 5.81 8.59 6.1 6.1C8.59 5.81 12.14 6.69 13.32 9.53Z",
} as const;

/** One thing on the orbit. */
export interface OrbitItem {
  /** Its name, for screen readers and under the pointer. */
  label: string;
  /** What it shows, such as a logo's SVG. */
  icon?: ReactNode;
  /** A picture to show in place of `icon`. */
  src?: string;
  /** Makes it a link. */
  href?: string;
  /** Makes it a button, and runs when it is pressed. */
  onSelect?: () => void;
}

export interface OrbitProps extends Omit<ComponentProps<"div">, "children" | "draggable"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "temple-round"
   */
  preset?: "temple-round" | "evening-star" | "sikku-walk" | "lotus-pond" | "two-processions";
  /** What goes round, in order. */
  items: readonly OrbitItem[];
  /** What is in the middle, such as your own logo. */
  center?: ReactNode;
  /** What the items are, for screen readers. */
  label?: string;
  /**
   * The line they follow: `circle`, `ellipse`, `sikku`, `lotus`, or the `d` of a closed SVG path of
   * your own, which is made to fit.
   * @default "circle"
   */
  path?: "circle" | "ellipse" | "sikku" | "lotus" | (string & Record<never, never>);
  /**
   * How many rings they go round on. The inner of two turns the other way.
   * @default 1
   */
  rings?: 1 | 2;
  /**
   * How far the path reaches from the middle, in px. It shrinks where there is less room.
   * @default 160
   */
  radius?: number;
  /**
   * How far the path is turned, in degrees. A circle looks the same however it is turned.
   * @default -8
   */
  tilt?: number;
  /**
   * ellipse: how much smaller and dimmer the items at the back are, 0 to 1. Above 0 they pass
   * behind the middle.
   * @default 0.6
   */
  depth?: number;
  /**
   * Draws the path as a line of pulli dots.
   * @default true
   */
  showPath?: boolean;
  /**
   * How big an item is, in px. It never gets smaller than a finger can press.
   * @default 64
   */
  itemSize?: number;
  /**
   * The shape of an item's tile.
   * @default "round"
   */
  itemShape?: "round" | "square";
  /**
   * Which way they go.
   * @default "clockwise"
   */
  direction?: "clockwise" | "anticlockwise";
  /**
   * How fast they go: 1 is once round in `--duration-ambient`.
   * @default 1
   */
  speed?: number;
  /**
   * It turns with a drag, and runs on when it is thrown.
   * @default true
   */
  draggable?: boolean;
}
