import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { RailItem } from "../../lib/rail/rail";

export const helixGalleryStyles = tv({
  slots: {
    root: "relative isolate flex w-full flex-col items-center gap-4",
    // As tall as its turns, and never taller than the window or the box it is put in.
    stage: [
      "relative min-h-72 w-full max-w-full shrink touch-pan-y select-none overflow-hidden rounded-surface outline-none",
      "focus-visible:shadow-focus-ring",
    ],
    // The camera. It isn't part of the 3D itself, so it can fade as one.
    layer: "absolute inset-0",
    spiral: "absolute top-1/2 left-1/2 size-0 [transform-style:preserve-3d]",
    card: "absolute top-0 left-0 rounded-(--helix-radius) will-change-transform",
    face: "relative size-full overflow-hidden rounded-(--helix-radius) bg-muted shadow-overlay",
    image: "pointer-events-none block size-full object-cover",
    fade: "pointer-events-none absolute inset-0 bg-background opacity-(--helix-fade)",
    line: "pointer-events-none absolute overflow-visible text-accent",
    strand: "[stroke-width:calc(2px*var(--helix-line,1))]",
    dots: "[stroke-width:calc(7px*var(--helix-line,1))]",
    // It keeps its height without words, so the page never jumps.
    caption: "m-0 min-h-6 px-6 text-center font-medium text-foreground text-sm",
    controls: "flex items-center justify-center gap-3",
    list: "sr-only",
  },
  variants: {
    drag: { true: { stage: "cursor-grab active:cursor-grabbing" } },
    mono: { true: { image: "grayscale" } },
  },
});

/** One picture on the spiral. */
export interface HelixGalleryItem extends RailItem {
  /** The picture's address. */
  src: string;
}

export interface HelixGalleryProps
  extends Omit<ComponentProps<"section">, "children" | "onChange" | "draggable"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "slow-climb"
   */
  preset?: "slow-climb" | "ribbon-stair" | "thoranam-twist" | "wide-well";
  /** The pictures, in order. After the last comes the first. */
  items: readonly HelixGalleryItem[];
  /** What the pictures are, for screen readers. */
  label?: string;
  /**
   * What moves it: itself, a drag, the scroll of the page (or of the box it is in), or all three.
   * The buttons and the arrow keys always do.
   * @default "self"
   */
  move?: "self" | "drag" | "scroll" | "all";
  /**
   * Which way the cards go by themselves and as the page scrolls down.
   * @default "up"
   */
  direction?: "up" | "down";
  /**
   * How fast it moves by itself, in cards a second.
   * @default 0.4
   */
  speed?: number;
  /**
   * How many turns of the spiral show. With `perTurn` and `rise` they make its height.
   * @default 2
   */
  turns?: number;
  /**
   * How wide the spiral is, in px from its middle.
   * @default 200
   */
  radius?: number;
  /**
   * How many cards go once round.
   * @default 8
   */
  perTurn?: number;
  /**
   * How much higher each card is than the next, in px.
   * @default 56
   */
  rise?: number;
  /**
   * A kolam line winds along the spiral, round a pulli dot between each two cards.
   * @default false
   */
  line?: boolean;
  /**
   * How wide a card is, in px.
   * @default 132
   */
  cardWidth?: number;
  /**
   * The shape of a card.
   * @default "portrait"
   */
  aspect?: "portrait" | "square" | "landscape";
  /**
   * The corners of a card, in px.
   * @default 12
   */
  cardRadius?: number;
  /**
   * Whether every card faces the viewer, or out from the spiral, so those at the back show their
   * other side.
   * @default "viewer"
   */
  facing?: "viewer" | "outward";
  /**
   * How far each card is turned from there, in degrees.
   * @default 0
   */
  cardTurn?: number;
  /**
   * How much larger the nearest card is.
   * @default 1.25
   */
  frontScale?: number;
  /**
   * How far the cards at the back fade into the page, 0 to 1.
   * @default 0.45
   */
  depthFade?: number;
  /**
   * How much of the height the cards fade over at the top and at the bottom.
   * @default 0.25
   */
  edgeFade?: number;
  /**
   * How much the cards blur there, in px.
   * @default 4
   */
  edgeBlur?: number;
  /**
   * The pictures are black and white.
   * @default false
   */
  mono?: boolean;
  /**
   * Whether the front card's caption shows under the spiral. Pictures without one show none.
   * @default "front"
   */
  captions?: "front" | "none";
  /**
   * The card in front at the start, from 0.
   * @default 0
   */
  defaultIndex?: number;
  /** Called with a card's number, from 0, when it comes to the front. */
  onChange?: (index: number) => void;
}
