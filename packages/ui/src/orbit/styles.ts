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
 * Paths drawn on a 32 × 32 grid as one closed line: a sikku line that weaves round the middle, and
 * a lotus of four petals.
 */
export const orbitPaths = {
  sikku:
    "M22.44 9.56C25.66 10.73 28 12.88 28 16C28 26 4 26 4 16C4 9.12 15.35 6.97 22.44 9.56C25.03 16.65 22.88 28 16 28C6 28 6 4 16 4C19.12 4 21.27 6.34 22.44 9.56",
  lotus:
    "M12 12H20C25.4 12 29.4 10 29.4 6.6S27 2.6 24.6 2.6S20 6.6 20 12V20C20 25.4 22 29.4 25.4 29.4S29.4 27 29.4 24.6S25.4 20 20 20H12C6.6 20 2.6 22 2.6 25.4S5 29.4 7.4 29.4S12 25.4 12 20V12C12 6.6 10 2.6 6.6 2.6S2.6 5 2.6 7.4S6.6 12 12 12",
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
