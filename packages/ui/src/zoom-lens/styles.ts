import type { ReactNode, Ref } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";
import { focusRing } from "../../system/control";

export const zoomLensStyles = tv({
  slots: {
    root: ["relative isolate block", focusRing],
    picture: "block h-auto w-full",
    // Its place is a transform, so moving it never lays the page out again.
    lens: "pointer-events-none absolute top-0 left-0 z-10 size-(--lens-size) select-none",
    // Grows out of the point it shows.
    show: [
      "absolute inset-0 origin-center transition-[opacity,scale] duration-(--duration-base) ease-(--ease-enter)",
      "scale-60 opacity-0 data-[shown]:scale-100 data-[shown]:opacity-100",
      "[[data-still]_&]:transition-none",
    ],
    window: "absolute inset-0 overflow-hidden rounded-full",
    // Larger than the window, so the rim has something past its edge to bend in.
    bent: "absolute overflow-hidden",
    copy: "absolute top-0 left-0 origin-top-left *:max-w-none",
    light: "absolute inset-0 rounded-full shadow-[shadow:var(--lens-edge)]",
    shadow: "absolute inset-0 rounded-full",
  },
  variants: {
    style: {
      // The lens slides under the picture's own edge.
      zoom: {
        root: "overflow-clip",
        light: "contrast-more:border contrast-more:border-foreground",
      },
      glass: { light: "contrast-more:border contrast-more:border-foreground" },
    },
  },
  defaultVariants: { style: "zoom" },
});

export interface ZoomLensProps {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "clear-loupe"
   */
  preset?:
    | "clear-loupe"
    | "jewellers-eye"
    | "well-water"
    | "river-bead"
    | "glass-bangle"
    | "bottle-glass";
  /** The image to look into. Leave it out to put the lens over `children`. */
  src?: string;
  /** What the image shows, for people who can't see it. */
  alt?: string;
  /** A larger copy of the image, fetched when the lens first shows, for finer detail. */
  zoomSrc?: string;
  /** Any content to look into in place of an image. The lens shows a copy of it. */
  children?: ReactNode;
  /**
   * A lens that shows under the pointer, or a piece of clear glass that lies on the content.
   * @default "zoom"
   */
  style?: "zoom" | "glass";
  /**
   * How many times larger it shows things, 1.5 to 4.
   * @default 2
   */
  zoom?: number;
  /**
   * How wide the lens is, in px, 80 to 320.
   * @default 160
   */
  size?: number;
  /**
   * The glass: a solid bead, or a ring with an open middle.
   * @default "bead"
   */
  glass?: "bead" | "ring";
  /**
   * How far the picture bends near the rim, 0 to 1. The middle stays flat.
   * @default 0.8
   */
  bend?: number;
  /**
   * How far the picture parts into colours near the rim, 0 to 1.
   * @default 0.4
   */
  fringe?: number;
  /**
   * How soft the rim is, 0 to 1: the lens fades into the picture, and glass blurs near its edge.
   * @default 0.18
   */
  softness?: number;
  /**
   * How much colour the glass has, 0 to 1.
   * @default 0
   */
  tint?: number;
  /**
   * The colour of that tint. A theme colour or any CSS colour.
   * @default "accent"
   */
  color?: ColorToken | CssColor;
  /**
   * How strong the glass's shadow is, 0 to 1.
   * @default 0.5
   */
  shadow?: number;
  /**
   * How far the lens trails behind the pointer, 0 to 1.
   * @default 0.4
   */
  lag?: number;
  /**
   * Where the glass lies when nobody moves it: shares of the width, from the start edge, and of
   * the height.
   * @default [0.5, 0.5]
   */
  rest?: readonly [number, number];
  /**
   * What it is, for screen readers.
   * @default "Magnifier"
   */
  label?: string;
  /**
   * How to use it with the keyboard, for screen readers.
   * @default "Arrow keys move the lens, Escape puts it away"
   */
  hint?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}
