import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";

export const scrollCardsStyles = tv({
  slots: {
    // --scroll-view is the height of what scrolls it, once the page is live.
    root: "m-0 flex w-full list-none flex-col p-0 [--pile-view:var(--scroll-view,100svh)]",
    place: "min-w-0",
    card: "relative origin-top overflow-clip border border-border bg-surface",
    shade: "pointer-events-none absolute inset-0 bg-media-ground opacity-0",
  },
  variants: {
    still: {
      true: {},
      false: {
        place: "sticky",
        // The way the finished pile stays pinned for a moment, before it all scrolls away.
        root: "after:block after:h-[calc(var(--pile-view)*0.3)] after:shrink-0 after:content-['']",
      },
    },
  },
});

export interface ScrollCardsProps extends Omit<ComponentProps<"ol">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "palm-cards"
   */
  preset?: "palm-cards" | "slate-pile" | "letter-tray" | "tea-tins";
  /** The cards, in order. They may differ in height. */
  children: ReactNode;
  /**
   * How far each card pins under the one before it, in px.
   * @default 12
   */
  offset?: number;
  /**
   * How large a card is once the next has covered it, 0.85 to 1. Each one after that sends it as
   * far back again.
   * @default 0.96
   */
  scale?: number;
  /**
   * How much a card dims each time it is covered, 0 to 1.
   * @default 0.15
   */
  dim?: number;
  /**
   * How much a card blurs each time it is covered, in px.
   * @default 0
   */
  blur?: number;
  /**
   * How far a covered card turns, in degrees: one to one side, the next to the other.
   * @default 0
   */
  tilt?: number;
  /**
   * The cards' corners, in px.
   * @default 20
   */
  radius?: number;
  /**
   * How far apart the cards are before they pin, in px.
   * @default 40
   */
  distance?: number;
  /**
   * How far down the view the first card pins, in percent of its height.
   * @default 12
   */
  top?: number;
}
