import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";

export const stickyRevealStyles = tv({
  slots: {
    // --scroll-view is the height of what scrolls it, once the page is live.
    root: "w-full lg:grid lg:grid-cols-2 lg:gap-[8%] [--reveal-view:var(--scroll-view,100svh)]",
    steps: "m-0 flex list-none flex-col gap-16 p-0 lg:gap-0 lg:py-[calc(var(--reveal-view)*0.15)]",
    step: "flex flex-col gap-6 lg:min-h-[calc(var(--reveal-view)*0.7)] lg:justify-center",
    words: [
      "flex flex-col gap-2 text-foreground",
      "transition-colors duration-(--duration-slow) ease-standard motion-reduce:transition-none",
    ],
    number: "font-mono text-sm tabular-nums",
    title: "m-0 font-semibold text-2xl leading-tight tracking-tight",
    text: "m-0 text-base leading-relaxed",
    side: "hidden lg:block",
    pinned: "sticky top-0 flex h-(--reveal-view) items-center",
    // The step's own picture, on a small screen.
    own: "relative w-full overflow-hidden bg-muted lg:hidden [&_img]:size-full [&_img]:object-cover",
    frame: "relative w-full max-h-[calc(var(--reveal-view)*0.86)] overflow-hidden bg-muted",
    layer: [
      "absolute inset-0 overflow-hidden",
      "transition-[opacity,transform,clip-path] duration-(--duration-page) ease-standard motion-reduce:transition-none",
      "[&_img]:size-full [&_img]:object-cover",
    ],
    // Moves against its layer, so the picture seems to be behind the edge that uncovers it.
    inner:
      "size-full transition-transform duration-(--duration-page) ease-standard motion-reduce:transition-none",
  },
  variants: {
    side: { end: {}, start: { side: "lg:-order-1" } },
    aspect: {
      portrait: { frame: "aspect-4/5", own: "aspect-4/3" },
      square: { frame: "aspect-square", own: "aspect-square" },
      landscape: { frame: "aspect-3/2", own: "aspect-3/2" },
    },
    effect: { fade: {}, slide: {}, wipe: {} },
    /** Where a layer's step is: the one in view, one that has passed, or one to come. */
    place: { now: {}, before: {}, after: {} },
    current: { true: {}, false: { words: "lg:text-muted-foreground" } },
    still: {
      true: { layer: "transition-none", inner: "transition-none", words: "transition-none" },
    },
  },
  // Later layers lie on top, so one that has passed only waits under the next.
  compoundVariants: [
    { effect: "fade", place: "after", class: { layer: "opacity-0", inner: "scale-105" } },
    { effect: "slide", place: "after", class: { layer: "translate-y-full" } },
    { effect: "slide", place: "before", class: { layer: "-translate-y-1/4" } },
    {
      effect: "wipe",
      place: "after",
      class: { layer: "[clip-path:inset(100%_0_0_0)]", inner: "translate-y-1/5" },
    },
    {
      effect: "wipe",
      place: ["now", "before"],
      class: { layer: "[clip-path:inset(0_0_0_0)]" },
    },
  ],
});

/** One step and what shows beside it. */
export interface StickyRevealStep {
  title: string;
  /** What the step says. */
  text?: ReactNode;
  /** The picture's address. */
  src?: string;
  /** What the picture shows, for people who can't see it. */
  alt?: string;
  /** Anything else to show in place of the picture, such as a video or a chart. */
  media?: ReactNode;
}

export interface StickyRevealProps extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "court-steps"
   */
  preset?: "court-steps" | "river-turn" | "dye-strip" | "window-seat";
  /** The steps, in order. */
  steps: readonly StickyRevealStep[];
  /**
   * How one picture gives way to the next.
   * @default "fade"
   */
  effect?: "fade" | "slide" | "wipe";
  /**
   * The side the picture is pinned on, from 1024 px.
   * @default "end"
   */
  side?: "end" | "start";
  /**
   * The picture's shape.
   * @default "portrait"
   */
  aspect?: "portrait" | "square" | "landscape";
  /**
   * The picture's corners, in px.
   * @default 16
   */
  radius?: number;
  /**
   * Shows each step's number over its title.
   * @default false
   */
  numbers?: boolean;
  /** Called with a step's number, from 0, when it comes into view. */
  onChange?: (step: number) => void;
}
