import type { ReactNode } from "react";
import { tv } from "tailwind-variants";
import type { CardProps } from "../card";

export const sideHoverStyles = tv({
  slots: {
    // Clipped rather than hidden, so the card can't be scrolled by what waits outside it.
    root: "group/side p-0",
    clip: "relative overflow-clip rounded-[inherit]",
    media:
      "*:block *:h-full *:w-full *:object-cover *:select-none [&>*]:[scale:var(--k-grow)] will-change-transform",
    panel: [
      "absolute inset-0 flex flex-col justify-end text-(--media-foreground) opacity-0 data-shown:opacity-100",
      "transition-opacity duration-(--duration-base) ease-standard data-sliding:transition-none",
      // Dark enough under the words for 4.5:1 on any picture.
      "bg-[linear-gradient(to_top,color-mix(in_oklab,var(--media-ground)_88%,transparent),color-mix(in_oklab,var(--media-ground)_calc(var(--k-shade)*100%),transparent)_45%,color-mix(in_oklab,var(--media-ground)_calc(var(--k-shade)*55%),transparent))]",
      "group-data-still/side:transition-none motion-reduce:transition-none",
      // A finger has no side to come from, so the caption is always there.
      "pointer-coarse:opacity-100",
    ],
    words: "flex flex-col items-start gap-1.5 p-5 text-sm",
  },
});

export interface SideHoverProps extends Omit<CardProps, "content"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "sliding-door"
   */
  preset?: "sliding-door" | "soft-curtain" | "quick-shutter" | "train-window";
  /** The image, or anything else that fills the card. */
  children: ReactNode;
  /** What the caption says. Links and buttons in it work as usual. */
  content: ReactNode;
  /**
   * How the caption comes in with the pointer: from the side the pointer came from, or with a fade.
   * Focus always fades it in.
   * @default "slide"
   */
  caption?: "slide" | "fade";
  /**
   * How dark the caption's ground is over the image, 0 to 1.
   * @default 0.7
   */
  shade?: number;
  /**
   * The motion spring the caption slides on.
   * @default "gentle"
   */
  spring?: "gentle" | "snappy" | "bouncy";
  /**
   * slide: how far the image gives way as the caption comes in, in px.
   * @default 12
   */
  shift?: number;
}
