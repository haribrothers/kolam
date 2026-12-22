import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";

export const cardShuffleStyles = tv({
  slots: {
    root: "relative isolate flex w-full flex-col items-center gap-6 overflow-x-clip rtl:[--shuffle-side:-1]",
    stage: "relative isolate grid max-w-full grid-cols-[minmax(0,auto)] place-items-center",
    card: "relative col-start-1 row-start-1 max-w-full will-change-transform",
    // Over the card that passes in front of them, so they can always be pressed.
    controls: "relative z-1 flex items-center gap-3",
    status: "sr-only",
  },
});

export interface CardShuffleProps extends Omit<ComponentProps<"section">, "children" | "onChange"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "slow-hands"
   */
  preset?: "slow-hands" | "flower-stall" | "stage-wings" | "stacked-ledger";
  /** The cards, the front one first. */
  children: ReactNode;
  /** What the cards are, for screen readers. */
  label?: string;
  /**
   * How long each card stays in front, in ms.
   * @default 4000
   */
  interval?: number;
  /**
   * The motion spring the cards come forward on.
   * @default "gentle"
   */
  spring?: "gentle" | "snappy" | "bouncy";
  /**
   * How far each card lies to the end of the one in front, in px.
   * @default 28
   */
  stepX?: number;
  /**
   * How far each card lies above the one in front, in px.
   * @default 20
   */
  stepY?: number;
  /**
   * How far the cards turn away from the reader, in degrees.
   * @default 4
   */
  lean?: number;
  /** Called with a card's number, from 0, when it comes to the front. */
  onChange?: (index: number) => void;
}
