import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";

export const cardDeckStyles = tv({
  slots: {
    // A card that flies off never makes the page scroll sideways.
    root: "relative isolate flex w-full flex-col items-center gap-5 overflow-x-clip",
    stage: [
      // A layer of its own, so a card on its way never covers the buttons.
      "isolate grid w-full grid-cols-[minmax(0,1fr)] touch-pan-y select-none place-items-center",
      // Only from side to side: a card may stand out above and below.
      "data-loose:[mask-image:linear-gradient(to_right,transparent,black_var(--k-free)_calc(100%-var(--k-free)),transparent)] [mask-clip:no-clip]",
    ],
    card: [
      "relative col-start-1 row-start-1 max-w-full rounded-card outline-none will-change-transform",
      "data-waiting:opacity-0 focus-visible:shadow-focus-ring",
    ],
    controls: "relative z-1 flex items-center gap-4",
    dots: "flex items-center gap-1.5",
    dot: "size-1.5 rounded-pill bg-input transition-[scale,background-color] duration-(--duration-base) ease-standard data-current:scale-150 data-current:bg-accent motion-reduce:transition-none",
    status: "sr-only",
  },
  variants: {
    layout: { pile: { stage: "px-4 pt-10 pb-2" }, fan: { stage: "px-4 pt-14 pb-8" } },
    front: { true: { card: "cursor-grab active:cursor-grabbing" }, false: {} },
  },
});

export interface CardDeckProps extends Omit<ComponentProps<"section">, "children" | "onChange"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "letter-pile"
   */
  preset?: "letter-pile" | "neat-ledger" | "dealt-hand" | "peacock-tail";
  /** The cards, the front one first. */
  children: ReactNode;
  /** What the deck holds, for screen readers. */
  label?: string;
  /**
   * A pile, or cards spread like a hand of them.
   * @default "pile"
   */
  layout?: "pile" | "fan";
  /**
   * pile: how much of each card shows above the one in front of it, in px.
   * @default 10
   */
  step?: number;
  /**
   * pile: how far the cards lie askew, in degrees.
   * @default 3
   */
  mess?: number;
  /**
   * fan: the angle from the first card to the last, in degrees.
   * @default 36
   */
  spread?: number;
  /**
   * How far the front card is dragged before it leaves, in px.
   * @default 120
   */
  threshold?: number;
  /**
   * The motion spring the cards move on.
   * @default "gentle"
   */
  spring?: "gentle" | "snappy" | "bouncy";
  /**
   * The cards spring in one after another when the deck comes into view, or are there at once.
   * @default "spring"
   */
  entrance?: "spring" | "none";
  /** Called with a card's number, from 0, when it comes to the front. */
  onChange?: (index: number) => void;
}
