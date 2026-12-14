import type { ReactNode } from "react";
import { tv } from "tailwind-variants";
import { focusRing, touchHitArea } from "../../system/control";

/**
 * A list people reorder by dragging, with the keyboard or with two clicks. While a pointer drags,
 * the item's own place becomes a dashed drop placeholder and a lifted copy follows the pointer;
 * while the keyboard moves it, the item itself moves and keeps its focus ring; an item picked up
 * with a click stays lifted, with a primary border, until a second click places it.
 */
export const sortableStyles = tv({
  slots: {
    root: "flex flex-col gap-2",
    list: "",
    item: "relative min-w-0 list-none",
    box: [
      "flex min-h-9 w-full min-w-0 items-center gap-2 rounded-control border-[length:var(--border-width-surface,1px)] border-[color:var(--border-color-surface,var(--border))] bg-surface px-2.5 py-1.5 text-foreground text-sm",
      "pointer-coarse:min-h-touch-min",
      "group-data-placeholder/item:border-dashed group-data-placeholder/item:bg-muted",
      "group-data-keyboard/item:shadow-[shadow:var(--overlay-shadow,var(--shadow-overlay))]",
      "group-data-picked/item:border-primary group-data-picked/item:shadow-[shadow:var(--overlay-shadow,var(--shadow-overlay))]",
    ],
    whole: ["cursor-grab touch-none select-none", focusRing],
    handle: [
      "relative flex size-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-badge text-muted-foreground hover:bg-hover group-data-placeholder/item:invisible",
      focusRing,
      touchHitArea,
    ],
    grip: "flex size-icon-sm shrink-0 text-muted-foreground group-data-placeholder/item:invisible [&_svg]:size-full",
    content: "min-w-0 flex-1 group-data-placeholder/item:invisible",
    overlay:
      "-rotate-1 cursor-grabbing border-primary shadow-[shadow:var(--overlay-shadow,var(--shadow-overlay))]",
    status: "caption min-h-4 text-muted-foreground",
  },
  variants: {
    orientation: {
      vertical: { list: "flex flex-col gap-2" },
      horizontal: { list: "flex flex-row flex-wrap gap-2" },
      grid: { list: "grid grid-cols-[repeat(auto-fill,minmax(--spacing(32),1fr))] gap-2" },
    },
  },
  defaultVariants: { orientation: "vertical" },
});

export interface SortableProps {
  /** The items in their current order. Each `SortableItem` takes one of these ids. */
  items: { id: string }[];
  /** Called with the ids in their new order when an item is dropped somewhere new. */
  onReorder: (ids: string[]) => void;
  /** `vertical` list (default), `horizontal` row, or `grid`. */
  orientation?: "vertical" | "horizontal" | "grid";
  /** Drag only by a grip button at the start of each item, for items with their own controls. */
  handle?: boolean;
  /** Names the list for assistive tech. */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  className?: string;
  /** `SortableItem` elements, in the order of `items`. */
  children?: ReactNode;
}

export interface SortableItemProps {
  id: string;
  /**
   * What announcements call the item ("Picked up Build"). Defaults to the item's text when its
   * children are a string.
   */
  label?: string;
  className?: string;
  children?: ReactNode;
}

/** The announcements made while an item moves; positions count from 1. */
export const announce = {
  pickedUp: (label: string) => `Picked up ${label}. Use arrows, Space to drop.`,
  pickedUpByClick: (label: string) =>
    `Picked up ${label}. Click the item whose place it takes, or press Escape.`,
  over: (label: string, position: number, count: number) =>
    `${label} is over position ${position} of ${count}.`,
  moved: (label: string, position: number, count: number) =>
    `${label} moved to position ${position} of ${count}.`,
  cancelled: (label: string, position: number, count: number) =>
    `Cancelled. ${label} is back in position ${position} of ${count}.`,
  instructions:
    "Press Space to pick up an item. Use the arrow keys to move it, Space to drop, Escape to cancel. Or click an item, then click the item whose place it takes.",
};

/** Moves the item at `from` to `to`, shifting the ones between. */
export function moveId(ids: readonly string[], from: number, to: number): string[] {
  const next = [...ids];
  const [moved] = next.splice(from, 1);
  if (moved !== undefined) next.splice(to, 0, moved);
  return next;
}
