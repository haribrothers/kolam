import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

/** A pool's place: its middle, as shares of the box, and how much larger than usual it is. */
type Place = readonly [x: number, y: number, scale: number];

/** Where each pool is at the start and after one and two thirds of a round, then back. */
export const washPaths: readonly (readonly [Place, Place, Place])[] = [
  [
    [0.18, 0.22, 1],
    [0.42, 0.6, 1.15],
    [0.1, 0.78, 0.9],
  ],
  [
    [0.84, 0.3, 1.05],
    [0.58, 0.12, 0.9],
    [0.9, 0.72, 1.15],
  ],
  [
    [0.5, 0.95, 1],
    [0.85, 0.85, 1.1],
    [0.45, 0.4, 0.95],
  ],
];

/** A pool's radius as a share of the box's longer side. */
export const washReach = 0.42;

/** Each pool's colour fades from its middle to its edge in these steps: how far out, how strong. */
export const washFade = [
  [0, 1],
  [0.3, 0.8],
  [0.6, 0.35],
  [0.8, 0.1],
  [1, 0],
] as const;

/** Where gooey pools end: the strength is multiplied and cut, so two that meet flow together. */
export const washGoo = [9, 2.6] as const;

/** How much of the pools shows in the gap between two slats. */
export const washGap = 0.12;

const at = ([x, y, scale]: Place) =>
  `transform:translate(${x * 100}cqw,${y * 100}cqh) scale(${scale})`;

export const washKeyframes = washPaths
  .map(
    ([first, second, third], index) =>
      `@keyframes kolam-wash-${index + 1}{0%,100%{${at(first)}}33%{${at(second)}}67%{${at(third)}}}`,
  )
  .join("");

export const colourWashStyles = tv({
  slots: {
    root: "group/wash relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    pools: "absolute inset-0 [container-type:size]",
    pool: [
      "absolute -left-[calc(var(--k-reach)*100cqmax)] -top-[calc(var(--k-reach)*100cqmax)]",
      "size-[calc(var(--k-reach)*200cqmax)] rounded-full",
      "[animation-duration:calc(var(--duration-ambient)/var(--k-speed))] [animation-timing-function:var(--ease-in-out)] [animation-iteration-count:infinite]",
      "group-data-paused/wash:[animation-play-state:paused]",
      "group-data-still/wash:animate-none motion-reduce:animate-none",
    ],
  },
  variants: {
    style: {
      pools: {},
      blinds: {
        pools:
          "[mask-image:linear-gradient(to_right,var(--k-gap),black_50%,var(--k-gap))] [mask-size:calc(100%/var(--k-slats))_100%]",
      },
    },
  },
  defaultVariants: { style: "pools" },
});

export interface ColourWashProps extends Omit<ComponentProps<"div">, "style"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "holi-morning"
   */
  preset?: "holi-morning" | "silk-blinds" | "oil-lamp" | "old-film";
  /** The pools on their own, or seen through soft vertical slats. */
  style?: "pools" | "blinds";
  /** How many slats "blinds" has: 6 to 40. */
  slats?: number;
  /** Pools that fade into each other, or that flow together where they meet. */
  blend?: "soft" | "gooey";
  /** Adds a fine film grain. */
  grain?: boolean;
  /** The first pool's colour: a theme colour, or any CSS colour. */
  color1?: ColorToken | CssColor;
  /** The second pool's colour: a theme colour, or any CSS colour. */
  color2?: ColorToken | CssColor;
  /** The third pool's colour: a theme colour, or any CSS colour. */
  color3?: ColorToken | CssColor;
  /** How strong the colours are: 0.1 to 1. */
  strength?: number;
  /** How fast the pools drift: at 1, one round takes the theme's ambient duration. 0.2 to 2. */
  speed?: number;
  /** How far the colours are softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the colours take to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}
