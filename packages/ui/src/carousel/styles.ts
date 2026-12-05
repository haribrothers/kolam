import type { HTMLAttributes, ReactNode } from "react";
import { tv } from "tailwind-variants";
import { focusRing } from "../../system/control";

export const carouselStyles = tv({
  slots: {
    root: "group/carousel relative flex w-full flex-col items-center gap-3",
    frame: "flex w-full items-center gap-3",
    // Slides scroll natively, so touch screens swipe them; snapping lands each on a slide.
    viewport: [
      "relative flex min-w-0 flex-1 gap-4 overscroll-contain scroll-smooth motion-reduce:scroll-auto",
      "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
      focusRing,
    ],
    slide: [
      "min-w-0 shrink-0 grow-0 snap-start snap-always",
      "basis-[calc((100%-(var(--slides-per-view)-1)*var(--spacing)*4)/var(--slides-per-view))]",
    ],
    // Arrows and the play button are 32 px round outline buttons.
    control: "shrink-0 [--button-radius:var(--radius-full)] [--control-h:var(--control-sm)]",
    arrow: "size-icon-sm",
    dots: "flex items-center gap-1",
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
    footer: "flex items-center gap-2",
    status: "sr-only text-muted-foreground text-xs group-focus-within/carousel:not-sr-only",
  },
  variants: {
    orientation: {
      horizontal: { viewport: "snap-x snap-mandatory overflow-x-auto" },
      vertical: {
        frame: "flex-col",
        viewport: "h-64 w-full flex-col snap-y snap-mandatory overflow-y-auto",
        arrow: "rotate-90",
      },
    },
  },
  defaultVariants: { orientation: "horizontal" },
});

export interface CarouselProps
  extends Omit<HTMLAttributes<HTMLElement>, "children" | "defaultValue" | "onChange"> {
  /** Next on the last slide goes back to the first, and Previous on the first to the last. */
  loop?: boolean;
  /**
   * Moves to the next slide every this many milliseconds. Stops while the slides are hovered or
   * focus is inside, never starts with reduced motion, and always shows a pause button.
   */
  autoplay?: number | false;
  /** How many slides show at once. */
  slidesPerView?: number;
  /** horizontal slides move sideways with Left and Right; vertical ones with Up and Down. */
  orientation?: "horizontal" | "vertical";
  /** The first slide in view at the start (zero-based). */
  defaultIndex?: number;
  /** Runs with the index of the first slide in view after it changes. */
  onIndexChange?: (index: number) => void;
  /** Each child is one slide. */
  children?: ReactNode;
}
