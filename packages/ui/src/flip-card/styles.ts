import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";
import { offWhenPlain } from "../../system/plain";
import type { CardProps } from "../card";

export const flipCardStyles = tv({
  slots: {
    root: "relative [perspective:var(--perspective-near)]",
    turn: "grid h-full grid-cols-[minmax(0,1fr)] [transform-style:preserve-3d]",
    face: [
      "col-start-1 row-start-1 h-full [backface-visibility:hidden]",
      // The button that turns the card covers it; what the side holds to press sits above it.
      "[&_:is(a,button,input,select,textarea,label,[tabindex]):not([data-turn])]:relative [&_:is(a,button,input,select,textarea,label,[tabindex]):not([data-turn])]:z-1",
      // An image at the top still runs to the card's edges, though that button comes before it.
      "[&>[data-turn]+[data-slot=card-media]]:-mt-(--card-pad) [&>[data-turn]+[data-slot=card-media]]:rounded-t-[inherit]",
    ],
    cover:
      "absolute inset-0 cursor-pointer rounded-[inherit] outline-none focus-visible:shadow-focus-ring",
    shade: `pointer-events-none absolute inset-0 z-2 rounded-[inherit] bg-media-ground opacity-0 ${offWhenPlain}`,
  },
  variants: {
    drag: {
      true: { root: "select-none", cover: "active:cursor-grabbing" },
      false: {},
    },
    axis: { y: {}, x: {} },
    side: { front: {}, back: {} },
    still: { true: { face: "transition-opacity duration-(--duration-fast)" }, false: {} },
    shown: { true: {}, false: {} },
  },
  compoundVariants: [
    // A finger that moves up or down still scrolls the page.
    { drag: true, axis: "y", class: { root: "touch-pan-y" } },
    { still: false, side: "back", axis: "y", class: { face: "[transform:rotateY(180deg)]" } },
    { still: false, side: "back", axis: "x", class: { face: "[transform:rotateX(180deg)]" } },
    { still: true, shown: false, class: { face: "opacity-0" } },
  ],
});

export interface FlipCardProps
  extends Omit<ComponentProps<"div">, "children">,
    Pick<CardProps, "padding"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "playing-card"
   */
  preset?: "playing-card" | "wall-calendar" | "coin-toss" | "quiet-turn";
  /** What its front shows. */
  front: ReactNode;
  /** What its back shows. */
  back: ReactNode;
  /**
   * The line it turns round: `y` turns it side to side, `x` top to bottom.
   * @default "y"
   */
  axis?: "y" | "x";
  /**
   * It turns with a drag or a flick across it. With `axis="x"` a mouse or a pen drags it up and
   * down, and a finger taps it, since a finger that moves up or down scrolls the page.
   * @default true
   */
  drag?: boolean;
  /**
   * How far it comes toward the reader half way through a turn, in px.
   * @default 48
   */
  rise?: number;
  /**
   * How dark a side gets as it turns away from the light, 0 to 0.6.
   * @default 0.25
   */
  shade?: number;
  /** Shows the back. Set it with `onFlippedChange` to control the card yourself. */
  flipped?: boolean;
  /** Shows the back at first. */
  defaultFlipped?: boolean;
  /** Called with true when it turns to its back, and false when it turns to its front. */
  onFlippedChange?: (flipped: boolean) => void;
  /**
   * What the button on the front says to a screen reader.
   * @default "Turn to the back"
   */
  frontLabel?: string;
  /**
   * What the button on the back says to a screen reader.
   * @default "Turn to the front"
   */
  backLabel?: string;
}
