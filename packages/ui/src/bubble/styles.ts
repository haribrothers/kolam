import type { ReactNode } from "react";
import { tv } from "tailwind-variants";

export const bubbleStyles = tv({
  slots: {
    // Never wider than 80% of the thread it sits in.
    root: "flex w-fit min-w-0 max-w-[80%] flex-col gap-1",
    content: "min-w-0 break-words rounded-2xl px-3.25 py-2.25 text-sm leading-normal",
    // Folds after --bubble-lines lines.
    folded: "line-clamp-(--bubble-lines)",
    more: "h-6! self-start font-medium no-underline hover:underline",
    reactions: "flex flex-wrap gap-1",
    reaction: [
      "h-6! gap-1 rounded-full! border border-border bg-surface px-2! font-normal text-xs! tabular-nums [&_svg]:size-3.5!",
      "aria-pressed:border-accent aria-pressed:bg-accent-subtle! aria-pressed:hover:bg-accent-subtle!",
    ],
  },
  variants: {
    variant: {
      default: { content: "bg-muted text-foreground" },
      primary: { content: "bg-primary text-primary-foreground", more: "text-primary-foreground!" },
      outline: { content: "border border-border bg-surface text-foreground" },
      // No surface and no side padding, so the text lines up with the name above it.
      ghost: { content: "bg-transparent px-0 text-foreground" },
    },
    align: {
      start: { root: "me-auto items-start" },
      end: { root: "ms-auto items-end" },
    },
    group: {
      single: {},
      first: {},
      // Bubbles in a run from one sender sit 2 px apart.
      middle: { root: "mt-0.5" },
      last: { root: "mt-0.5" },
    },
  },
  compoundVariants: [
    // The corners on the side the bubble sits on are 4 px where it meets its neighbour in a run,
    // and at the bottom of a single or closing bubble.
    { align: "start", group: ["single", "first"], class: { content: "rounded-es-xs" } },
    {
      align: "start",
      group: ["middle", "last"],
      class: { content: "rounded-ss-xs rounded-es-xs" },
    },
    { align: "end", group: ["single", "first"], class: { content: "rounded-ee-xs" } },
    { align: "end", group: ["middle", "last"], class: { content: "rounded-se-xs rounded-ee-xs" } },
  ],
  defaultVariants: { variant: "default", align: "start", group: "single" },
});

export interface BubbleReaction {
  id: string;
  /** What the reaction means, such as "Like". Its button is named "Like, 3 people". */
  label: string;
  icon: ReactNode;
  count: number;
  /** Whether the reader has given this reaction. */
  pressed?: boolean;
}

export interface BubbleProps {
  /** default: received. primary: sent. outline: a bordered surface. ghost: plain text, no surface. */
  variant?: "default" | "primary" | "outline" | "ghost";
  /** The side of the thread it sits on: start for received, end for sent. */
  align?: "start" | "end";
  /** Its place in a run from one sender; corners on the grouped side are 4 px. */
  group?: "single" | "first" | "middle" | "last";
  /** Reactions shown under the bubble, each a toggle button. */
  reactions?: BubbleReaction[];
  /** Called with a reaction's id and its new state when the reader switches it. */
  onReactionChange?: (id: string, pressed: boolean) => void;
  /** Lines shown before "Show more"; the text never folds when unset. */
  collapseAfter?: number;
}

/** "Like, 3 people" or "Love, 1 person". */
export const reactionName = (label: string, count: number) =>
  `${label}, ${count} ${count === 1 ? "person" : "people"}`;
