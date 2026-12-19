import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

export const imageMorphStyles = tv({
  slots: {
    root: "group/morph relative isolate block touch-pan-y select-none overflow-hidden",
    // The image on show fades in over the last one, which goes once it is covered.
    image:
      "absolute inset-0 block size-full object-cover opacity-0 transition-opacity duration-slower ease-[step-end] data-[current]:z-1 data-[current]:opacity-100 data-[current]:ease-in-out",
    layer: "pointer-events-none absolute inset-0 z-1",
    canvas: "block size-full",
    controls: "absolute z-1 inset-x-0 bottom-0 flex items-center justify-end gap-2 p-3",
    turn: "bg-surface rtl:[&_svg]:-scale-x-100",
    count:
      "rounded-control border border-border bg-surface px-2 py-1 text-foreground text-sm tabular-nums",
    status: "sr-only",
  },
});

/** One image of the slideshow. */
export interface MorphImage {
  /** The image's address. An image from another site melts only if that site allows it. */
  src: string;
  /** What it shows, for people who can't see it. */
  alt: string;
}

export interface ImageMorphProps extends Omit<ComponentProps<"section">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "wet-paint"
   */
  preset?: "wet-paint" | "shore-wave" | "fine-powder" | "heat-haze";
  /** The images, in order. After the last comes the first. */
  images: readonly MorphImage[];
  /** What the slideshow is, for screen readers. */
  label?: string;
  /** The image on show, from 0, when your code holds it. */
  index?: number;
  /** The image it starts with, from 0. */
  defaultIndex?: number;
  /** Called with the new image's number when someone turns to it. */
  onIndexChange?: (index: number) => void;
  /** The images melt into each other, or one washes over the other from the side. */
  transition?: "melt" | "wipe";
  /** How far the images bend on the way. */
  strength?: number;
  /** How fine the pattern they melt through is: higher is finer. */
  scale?: number;
}

/** What the change draws, with every prop filled in. */
export type ImageMorphLook = Required<
  Pick<ImageMorphProps, "transition" | "strength" | "scale">
> & {
  index: number;
  /** 1 when it turns to the next image, -1 to the one before. */
  way: number;
};
