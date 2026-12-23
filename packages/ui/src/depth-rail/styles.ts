import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";
import type { RailItem } from "../../lib/rail/rail";
import type { ColorToken, CssColor } from "../../system/color";
import { focusRing } from "../../system/control";

export const depthRailStyles = tv({
  slots: {
    root: "relative isolate flex w-full flex-col items-center gap-4",
    stage: [
      "group/rail relative w-full cursor-grab touch-pan-y select-none overflow-hidden outline-none active:cursor-grabbing",
      // The card that leaves past the viewer grows out of the stage, so the stage has soft edges.
      "[mask-composite:intersect]",
      "[mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent),linear-gradient(to_bottom,transparent,black_20px,black_calc(100%-20px),transparent)]",
    ],
    rail: "absolute size-0",
    card: "absolute top-0 left-0 rounded-(--depth-radius) outline-none will-change-transform group-focus-visible/rail:data-front:shadow-focus-ring",
    face: "relative size-full overflow-hidden rounded-(--depth-radius) border border-border bg-muted",
    image: "pointer-events-none block size-full object-cover",
    content: "size-full overflow-hidden bg-surface",
    tint: "pointer-events-none absolute inset-0 opacity-(--depth-tint)",
    words: "grid justify-items-center px-6 text-center",
    // All in one place, so changing the words never moves what is under them.
    caption: [
      "invisible col-start-1 row-start-1 m-0 font-medium text-base text-foreground opacity-0",
      "transition-[opacity,visibility] duration-(--duration-fast) ease-standard motion-reduce:transition-none",
      // The old words go before the new ones come.
      "data-front:visible data-front:opacity-100 data-front:delay-(--duration-fast) data-front:duration-(--duration-base)",
    ],
    controls: "flex flex-wrap items-center justify-center gap-3",
    // On a touch screen the dots are as wide as a finger, so they get a line of their own.
    dots: "flex items-center gap-1 pointer-coarse:order-last pointer-coarse:w-full pointer-coarse:flex-wrap pointer-coarse:justify-center",
    dot: [
      "group/dot flex h-6 min-w-4 cursor-pointer items-center justify-center rounded-full px-0.5",
      "pointer-coarse:min-h-touch-min pointer-coarse:min-w-touch-min",
      focusRing,
    ],
    dotMark: [
      "block h-1.5 w-1.5 rounded-full bg-input transition-[width,background-color]",
      "duration-(--duration-fast) ease-standard motion-reduce:transition-none",
      "group-hover/dot:bg-input-hover group-aria-current/dot:w-4 group-aria-current/dot:bg-foreground",
    ],
    status: "sr-only",
  },
  variants: {
    still: { true: { caption: "transition-none", dotMark: "transition-none" } },
  },
});

/** One card of the rail. */
export interface DepthRailItem extends RailItem {
  /** Anything else to show in place of the picture, such as a customer's words. */
  content?: ReactNode;
}

export interface DepthRailProps extends Omit<ComponentProps<"section">, "children" | "onChange"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "long-verandah"
   */
  preset?: "long-verandah" | "temple-steps" | "monsoon-haze" | "side-street" | "lamp-lit";
  /** The cards, in order. */
  items: readonly DepthRailItem[];
  /** What the cards are, for screen readers. */
  label?: string;
  /**
   * How many cards are in view, the front one counted.
   * @default 4
   */
  depth?: number;
  /**
   * How far each card stands behind the one before it, in px.
   * @default 220
   */
  spacing?: number;
  /**
   * How far each card moves out to the side, in px.
   * @default 90
   */
  spread?: number;
  /**
   * How far the rail turns away from straight back, and its cards with it, in degrees.
   * @default 22
   */
  turn?: number;
  /**
   * The side the rail goes off to: the end of a line of text, or its start.
   * @default "end"
   */
  turnSide?: "end" | "start";
  /**
   * How far each card stands above the one before it, in px.
   * @default 0
   */
  rise?: number;
  /**
   * How wide the front card is, in px.
   * @default 204
   */
  cardWidth?: number;
  /**
   * The shape of a card.
   * @default "square"
   */
  aspect?: "square" | "portrait" | "landscape";
  /**
   * The corners of a card, in px.
   * @default 14
   */
  radius?: number;
  /**
   * How much each step back takes from a card's own colours, 0 to 1.
   * @default 0.2
   */
  falloff?: number;
  /**
   * How far the furthest card blurs, in px. Those between blur less.
   * @default 6
   */
  blur?: number;
  /**
   * What the cards take on as they stand further back: `background`, another theme colour or any
   * CSS colour.
   * @default "background"
   */
  tint?: "background" | ColorToken | CssColor;
  /**
   * It goes on to the next card by itself.
   * @default false
   */
  autoplay?: boolean;
  /**
   * autoplay: how long each card stays in front, in seconds.
   * @default 3.2
   */
  interval?: number;
  /**
   * After the last card comes the first.
   * @default true
   */
  loop?: boolean;
  /**
   * The card in front at the start, from 0.
   * @default 0
   */
  defaultIndex?: number;
  /** Called with a card's number, from 0, when it comes to the front. */
  onChange?: (index: number) => void;
}
