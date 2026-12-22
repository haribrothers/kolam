import type { ReactNode } from "react";
import { tv } from "tailwind-variants";
import type { CardProps } from "../card";

/**
 * The line the card is cut along while its corner is up, a little past its edges so its shadow
 * stays. Written out in full for each direction, since the styles are found by reading this file.
 */
const cutEnd = [
  "ltr:[clip-path:polygon(-4rem_-4rem,calc(100%+4rem)_-4rem,calc(100%+4rem)_calc(100%-var(--k-cut)-4rem),calc(100%-var(--k-cut)-4rem)_calc(100%+4rem),-4rem_calc(100%+4rem))]",
  "rtl:[clip-path:polygon(calc(100%+4rem)_-4rem,-4rem_-4rem,-4rem_calc(100%-var(--k-cut)-4rem),calc(var(--k-cut)+4rem)_calc(100%+4rem),calc(100%+4rem)_calc(100%+4rem))]",
];
const cutStart = [
  "ltr:[clip-path:polygon(calc(100%+4rem)_-4rem,-4rem_-4rem,-4rem_calc(100%-var(--k-cut)-4rem),calc(var(--k-cut)+4rem)_calc(100%+4rem),calc(100%+4rem)_calc(100%+4rem))]",
  "rtl:[clip-path:polygon(-4rem_-4rem,calc(100%+4rem)_-4rem,calc(100%+4rem)_calc(100%-var(--k-cut)-4rem),calc(100%-var(--k-cut)-4rem)_calc(100%+4rem),-4rem_calc(100%+4rem))]",
];
const plain = "contrast-more:hidden forced-colors:hidden [[data-theme=high-contrast]_&]:hidden";
const timed =
  "[transition-duration:var(--k-time,0s)] [transition-timing-function:var(--k-ease,ease-out)] group-data-still/peel:transition-none motion-reduce:transition-none";
/** A corner's way up has its own timing: a small lift, then the roll. */
const rolls = `${timed} group-data-peeled/peel:[transition-duration:var(--k-in-time,0s)] group-data-peeled/peel:[transition-timing-function:var(--k-in,ease-out)]`;

export const cardPeelStyles = tv({
  slots: {
    root: "group/peel relative isolate max-w-full rounded-[var(--card-radius,var(--radius-card))] has-[[data-peel]:focus-visible]:shadow-focus-ring",
    // What lies under the card: only its corner is ever seen.
    under: [
      "absolute inset-0 -z-1 overflow-hidden rounded-[inherit] bg-muted text-foreground",
      "border-[length:var(--card-border-width,var(--border-width-surface,1px))] border-[color:var(--card-border-color,var(--border-color-surface,var(--border)))]",
    ],
    offer: "absolute bottom-0 flex size-(--k-size) items-end p-2 text-xs leading-tight",
    // The shade the roll throws on it, which deepens as the corner lifts.
    cast: `pointer-events-none absolute bottom-0 size-(--k-size) opacity-0 transition-opacity group-data-peeled/peel:opacity-100 ${plain} ${rolls}`,
    front: `[--k-cut:0px] transition-[clip-path] group-data-peeled/peel:[--k-cut:calc(var(--k-size)-1px)] ${rolls}`,
    // Nearly flat while it is down, rolled up when peeled, with a shadow that grows as it lifts.
    flap: [
      `pointer-events-none absolute bottom-0 size-0 scale-0 transition-transform [--k-bend:0.3] group-data-peeled/peel:scale-100 group-data-peeled/peel:[--k-bend:1] ${rolls}`,
      "[filter:drop-shadow(0_3px_5px_color-mix(in_oklab,var(--media-ground)_34%,transparent))] contrast-more:[filter:none] [[data-theme=high-contrast]_&]:[filter:none]",
    ],
    // Turned so that the fold runs across and the corner points down.
    fold: "absolute top-[calc(var(--k-size)/-2)] h-0 w-0 -rotate-45 [perspective:var(--perspective-near,600px)] [transform-style:preserve-3d]",
    strip: `absolute left-1/2 w-0 origin-top transition-transform [transform-style:preserve-3d] ${rolls}`,
    face: "absolute top-0 left-[calc(var(--k-size)*-0.72)] h-[calc(100%+1px)] w-[calc(var(--k-size)*1.44)] overflow-hidden",
    // The card's own corner, border and radius included, seen through each strip.
    tip: "absolute left-1/2 size-(--k-size) origin-bottom-right rounded-ee-[var(--card-radius,var(--radius-card))]",
    // Its border is on the face alone: the underside ends in its own shadow.
    rim: "border-[color:var(--card-border-color,var(--border-color-surface,var(--border)))] border-r-[length:var(--card-border-width,var(--border-width-surface,1px))] border-b-[length:var(--card-border-width,var(--border-width-surface,1px))]",
    shade: `absolute inset-0 ${plain}`,
    button:
      "absolute bottom-0 z-3 size-(--k-size) cursor-pointer rounded-control outline-none pointer-coarse:min-h-touch-min pointer-coarse:min-w-touch-min",
    // The sticker.
    box: "group/peel relative isolate grid place-items-center",
    sticker:
      "relative cursor-pointer touch-pan-y select-none rounded-card outline-none will-change-transform focus-visible:shadow-focus-ring data-grab:cursor-grab data-grab:touch-none data-held:cursor-grabbing",
    part: `absolute inset-0 transition-[clip-path,transform] ${timed}`,
    // The part folded over throws a soft shadow on the face.
    over: "absolute inset-0 [filter:drop-shadow(0_1px_3px_color-mix(in_oklab,var(--media-ground)_30%,transparent))] contrast-more:[filter:none] [[data-theme=high-contrast]_&]:[filter:none]",
    picture: "absolute inset-0 size-full object-contain",
    light: `pointer-events-none absolute inset-0 ${plain}`,
  },
  variants: {
    corner: {
      end: {
        offer: "end-0 justify-end text-end",
        cast: "end-0 bg-[linear-gradient(135deg,color-mix(in_oklab,var(--media-ground)_52%,transparent)_52%,color-mix(in_oklab,var(--media-ground)_14%,transparent)_64%,transparent_80%)] rtl:-scale-x-100",
        front: cutEnd,
        flap: "end-0 rtl:[&>*]:-scale-x-100",
        button: "end-0 group-data-peeled/peel:[clip-path:polygon(0_0,100%_0,0_100%)]",
      },
      start: {
        offer: "start-0 justify-start",
        cast: "start-0 -scale-x-100 bg-[linear-gradient(135deg,color-mix(in_oklab,var(--media-ground)_52%,transparent)_52%,color-mix(in_oklab,var(--media-ground)_14%,transparent)_64%,transparent_80%)] rtl:scale-x-100",
        front: cutStart,
        flap: "start-0 ltr:[&>*]:-scale-x-100",
        button: "start-0 group-data-peeled/peel:[clip-path:polygon(0_0,100%_0,100%_100%)]",
      },
    },
  },
});

export interface CardPeelProps extends Omit<CardProps, "href" | "render" | "asChild"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "page-corner"
   */
  preset?: "page-corner" | "wide-turn" | "fruit-label" | "fridge-door" | "temple-foil";
  /**
   * What peels: a card's corner, or a sticker cut out of an image.
   * @default "corner"
   */
  shape?: "corner" | "sticker";
  /** corner: what is on the card. Keep the corner that peels free of it. */
  children?: ReactNode;
  /** What lies under the corner, such as an offer. */
  under?: ReactNode;
  /**
   * corner: which bottom corner peels.
   * @default "end"
   */
  corner?: "end" | "start";
  /**
   * How far it peels, in px.
   * @default 64
   */
  size?: number;
  /**
   * corner: how far the corner curls over, in degrees.
   * @default 160
   */
  curl?: number;
  /** sticker: the address of a cut-out image, with a clear background. */
  image?: string;
  /** sticker: what the image shows, for screen readers. */
  alt?: string;
  /**
   * sticker: how wide it is, in px.
   * @default 200
   */
  width?: number;
  /**
   * sticker: it can be pulled off, swung, thrown and put down anywhere in its box.
   * @default false
   */
  grab?: boolean;
  /**
   * sticker: how its face takes the light.
   * @default "gloss"
   */
  finish?: "gloss" | "matte" | "foil";
  /** The button's name, for screen readers. */
  peelLabel?: string;
}
