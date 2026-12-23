import type { MouseEvent, ReactNode, Ref } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";
import { focusRing } from "../../system/control";

export const magnifyBarStyles = tv({
  slots: {
    root: "relative w-fit pointer-coarse:[--bar-least:var(--touch-min,44px)]",
    // The toolbar keeps its size: only what is drawn in it grows, so the page never moves.
    bar: "relative w-fit max-w-none gap-(--bar-gap) border-0 bg-transparent p-2 shadow-none backdrop-filter-none",
    // The bar's ground, which widens as its icons do.
    plate: [
      "pointer-events-none absolute inset-0 rounded-[calc(var(--bar-item)*0.24+var(--space-2))]",
      "border-[length:var(--border-width-surface,1px)] border-[color:var(--float-border-color,var(--border-color-surface,var(--border)))] bg-[var(--float-bg,color-mix(in_oklab,var(--surface)_70%,transparent))] shadow-[shadow:var(--overlay-shadow,var(--shadow-overlay))]",
      "[-webkit-backdrop-filter:var(--float-filter,blur(var(--space-5))_saturate(1.6))] [backdrop-filter:var(--float-filter,blur(var(--space-5))_saturate(1.6))]",
      "[[data-transparency=reduce]_&]:bg-surface contrast-more:bg-surface",
    ],
    cell: "relative flex size-(--bar-item) shrink-0",
    button:
      "size-full h-full min-w-0 rounded-[24%] bg-transparent p-0 hover:bg-transparent active:bg-transparent focus-visible:shadow-none pointer-coarse:h-full pointer-coarse:min-w-0",
    // Grows away from the bar's base, so every icon stands on the same line.
    face: [
      "absolute inset-0 grid place-items-center rounded-[24%] border border-border bg-surface text-foreground shadow-sm",
      "group-focus-visible/item:shadow-focus-ring group-active/item:brightness-95",
      "[&_svg]:size-[46%]!",
    ],
    tinted:
      "border-transparent bg-[linear-gradient(160deg,color-mix(in_oklab,var(--bar-tint)_82%,white),var(--bar-tint)_70%)] text-[oklch(from_var(--bar-tint)_clamp(0,(0.7_-_l)*1000,1)_0_0)]",
    badge:
      "absolute -top-[10%] -end-[10%] grid h-[38%] min-w-[38%] place-items-center rounded-full bg-danger px-[8%] font-semibold text-[length:calc(var(--bar-item)*0.22)] text-danger-foreground leading-none tabular-nums",
    dot: "absolute size-1 rounded-full bg-foreground",
    tip: "whitespace-nowrap",
    // Text rows: each has --near, 0 to 1, for how near the pointer is.
    list: "m-0 flex list-none flex-col p-0",
    // Its end keeps room for the slide, so the words never leave the focus ring.
    row: [
      "group/row relative flex min-h-9 w-fit items-center gap-3 rounded-control py-1 pe-[calc(var(--bar-shift)+var(--space-2))] text-base no-underline pointer-coarse:min-h-touch-min",
      "text-[color:color-mix(in_oklab,var(--foreground)_calc(var(--near,0)*100%),var(--muted-foreground))] aria-[current=page]:font-medium aria-[current=page]:text-foreground",
      focusRing,
    ],
    rule: "relative h-px w-9 shrink-0 before:absolute before:inset-0 before:origin-left before:bg-current before:[transform:scaleX(calc(0.3+var(--near,0)*0.7))] rtl:before:origin-right group-aria-[current=page]/row:before:h-0.5 group-aria-[current=page]/row:before:bg-accent group-aria-[current=page]/row:before:[transform:none]",
    words:
      "flex items-baseline gap-2 [transform:translateX(calc(var(--near,0)*var(--bar-shift)))] rtl:[transform:translateX(calc(var(--near,0)*var(--bar-shift)*-1))]",
    index: "text-muted-foreground text-xs tabular-nums",
  },
  variants: {
    orientation: {
      horizontal: {
        face: "origin-bottom",
        dot: "-bottom-1.5 left-1/2 -translate-x-1/2",
        // The label stays above the icon as it grows.
        tip: "data-[side=top]:[transform:translateY(calc(var(--bar-lift,0px)*-1))]",
      },
      vertical: {
        face: "origin-left rtl:origin-right",
        dot: "-start-1.5 top-1/2 -translate-y-1/2",
        tip: "data-[side=left]:[transform:translateX(calc(var(--bar-lift,0px)*-1))] data-[side=right]:[transform:translateX(var(--bar-lift,0px))]",
      },
    },
  },
  defaultVariants: { orientation: "horizontal" },
});

export interface MagnifyBarItem {
  label: string;
  /** Leave it out of every item for a list of text links. */
  icon?: ReactNode;
  /** The colour of the icon's tile. A theme colour or any CSS colour. */
  color?: ColorToken | CssColor;
  /** Where it goes, for a link. */
  href?: string;
  /** Called when it is picked. An item that starts something hops once. */
  onSelect?: () => void;
  /** A count on the icon, which is part of the item's name. */
  badge?: number;
  /**
   * What the count counts, for screen readers.
   * @default "unread"
   */
  badgeLabel?: string;
  /** Marks an app that is open, or the current page. */
  active?: boolean;
}

export interface MagnifyBarProps {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "ripple-shelf"
   */
  preset?: "ripple-shelf" | "single-file" | "slow-swell" | "spring-step" | "side-rail";
  /** What the bar holds, in order. */
  items: readonly MagnifyBarItem[];
  /** Called when a link is picked. Call `event.preventDefault()` to go there with a router. */
  onPick?: (item: MagnifyBarItem, event: MouseEvent<HTMLElement>) => void;
  /**
   * What the bar is, for screen readers.
   * @default "Apps"
   */
  label?: string;
  /** @default "horizontal" */
  orientation?: "horizontal" | "vertical";
  /**
   * How many times its size an icon grows to under the pointer, 1.2 to 2.
   * @default 1.6
   */
  magnify?: number;
  /**
   * How far from the pointer icons and rows still answer to it, in px.
   * @default 200
   */
  reach?: number;
  /**
   * The size of an icon at rest, in px.
   * @default 48
   */
  itemSize?: number;
  /**
   * The space between icons, in px.
   * @default 10
   */
  gap?: number;
  /**
   * How springy the growth is, 0 to 1.
   * @default 0.3
   */
  bounce?: number;
  /**
   * Whether an item that starts something hops once.
   * @default true
   */
  launch?: boolean;
  /**
   * Shows each icon's label beside it when it is pointed at or has focus.
   * @default true
   */
  labels?: boolean;
  /**
   * How far a text row slides out, in px.
   * @default 24
   */
  shift?: number;
  /**
   * Numbers the text rows.
   * @default false
   */
  showIndex?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}
