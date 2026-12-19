import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

export const imageRippleStyles = tv({
  slots: {
    root: "relative isolate block overflow-hidden",
    image: "block size-full object-cover",
    text: "flex size-full items-center justify-center whitespace-nowrap text-center font-semibold text-6xl text-foreground tracking-tight group-data-[rippling]/ripple:opacity-0",
    layer: "pointer-events-none absolute inset-0",
    canvas: "block size-full",
  },
});

/** `style` picks the look here, so the box takes its inline styles from a class instead. */
export interface ImageRippleProps extends Omit<ComponentProps<"div">, "style" | "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "temple-tank"
   */
  preset?: "temple-tank" | "tiled-pool" | "monsoon-glass" | "signboard";
  /** What ripples: the image in `src`, or the words in `text`. */
  target?: "image" | "text";
  /** The image's address. An image from another site ripples only if that site allows it. */
  src?: string;
  /** What the image shows, for people who can't see it. Use "" for a decorative one. */
  alt?: string;
  /** The words that ripple when `target` is "text". */
  text?: string;
  /** The element the words are, such as "h1" for the page's heading. */
  as?: "h1" | "h2" | "h3" | "p" | "span";
  /** Rings that spread like drops on water, tiles that shift, or a churn under the pointer. */
  style?: "ripple" | "grid" | "turbulence";
  /** How far the picture bends. */
  strength?: number;
  /** How far a ripple spreads, in px. */
  size?: number;
}

/** What the ripple draws, with every prop filled in. */
export type ImageRippleLook = Required<
  Pick<ImageRippleProps, "target" | "text" | "style" | "strength" | "size">
> & { src: string };
