import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";
import { focusRing } from "../../system/control";

export const imageMorphStyles = tv({
  slots: {
    root: "group/morph relative isolate block touch-pan-y select-none overflow-hidden",
    // The slide on show fades in over the last one, which goes once it is covered. While the
    // drawing runs, both change at the end of its turn, under the drawing.
    slide:
      "absolute inset-0 opacity-0 transition-opacity duration-(--morph-length) ease-[step-end] data-[current]:z-1 data-[current]:opacity-100 data-[current]:ease-in-out group-data-[drawn]/morph:data-[current]:ease-[step-end]",
    image: "block size-full object-cover",
    // A slide of its own: its title beside the picture, on its ground.
    framed: "flex size-full items-center justify-center gap-[6%] px-[8%]",
    title:
      "min-w-0 max-w-[48%] flex-1 text-balance font-bold leading-none tracking-tight [font-size:calc(var(--morph-title)*clamp(2rem,7cqw,6rem))]",
    picture: "aspect-square h-(--morph-picture) w-auto rounded-card object-cover",
    layer: "pointer-events-none absolute inset-0 z-1",
    canvas: "block size-full select-none",
    scrim: "pointer-events-none absolute inset-0 z-1 bg-linear-to-t from-background to-transparent",
    caption:
      "pointer-events-none absolute inset-x-0 bottom-0 z-1 p-4 pe-40 font-semibold text-foreground text-lg",
    controls: "absolute z-1 inset-x-0 bottom-0 flex items-center justify-end gap-2 p-3",
    turn: "bg-surface rtl:[&_svg]:-scale-x-100",
    count:
      "rounded-control border border-border bg-surface px-2 py-1 text-foreground text-sm tabular-nums",
    dots: "flex items-center gap-1 rounded-control bg-surface px-2 py-1",
    dot: ["size-2.5 rounded-full bg-border data-[current]:bg-foreground", focusRing],
    status: "sr-only",
  },
});

/** One slide of the slideshow. */
export interface MorphImage {
  /** The image's address. An image from another site melts only if that site allows it. */
  src: string;
  /** What it shows, for people who can't see it. */
  alt: string;
  /** A title, shown large beside the image with `transition="bend"`, and as its caption. */
  title?: string;
  /** The ground of its slide with `transition="bend"`, a theme colour or any CSS colour. */
  ground?: ColorToken | CssColor;
}

export interface ImageMorphProps extends Omit<ComponentProps<"section">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "wet-paint"
   */
  preset?:
    | "wet-paint"
    | "heat-haze"
    | "shore-wave"
    | "monsoon-curtain"
    | "glass-sheet"
    | "aquarium"
    | "temple-bell"
    | "stepwell"
    | "conch-shell"
    | "whirlpool";
  /** The slides, in order. After the last comes the first. */
  images: readonly MorphImage[];
  /** What the slideshow is, for screen readers. */
  label?: string;
  /** The slide on show, from 0, when your code holds it. */
  index?: number;
  /** The slide it starts with, from 0. */
  defaultIndex?: number;
  /** Called with the new slide's number when someone turns to it. */
  onIndexChange?: (index: number) => void;
  /**
   * How one image becomes the next: it melts, a wavering edge pushes it across, a tall edge of glass bends it, rings carry it out, or it twists into the next.
   * @default "melt"
   */
  transition?: "melt" | "wipe" | "bend" | "ripple" | "whirl";
  /**
   * How long a change takes, in turns of the slower duration token.
   * @default 1
   */
  duration?: number;
  /**
   * How far the images bend on the way.
   * @default 1
   */
  strength?: number;
  /**
   * How fine the currents they melt through are: higher is finer.
   * @default 1.5
   */
  scale?: number;
  /**
   * How far the colours split as they bend.
   * @default 0.3
   */
  fringe?: number;
  /**
   * How far the slide on show drifts and grows slowly at rest.
   * @default 0
   */
  idleDrift?: number;
  /**
   * Turns to the next slide by itself, with a button to pause it.
   * @default false
   */
  autoplay?: boolean;
  /**
   * Seconds between turns when it plays by itself.
   * @default 5
   */
  autoplayDelay?: number;
  /**
   * After the last slide comes the first.
   * @default true
   */
  loop?: boolean;
  /**
   * Shows each slide's title, or its alt text, over its foot.
   * @default false
   */
  captions?: boolean;
  /**
   * Shows the Previous and Next buttons.
   * @default true
   */
  arrows?: boolean;
  /**
   * Shows a dot for each slide to go straight to it, instead of the count.
   * @default false
   */
  dots?: boolean;
  /**
   * The corners, in px.
   * @default 16
   */
  radius?: number;
  /**
   * How much the foot of the slide is shaded into the page's background, behind a caption.
   * @default 0
   */
  overlay?: number;
  /**
   * Another number gives other currents.
   * @default 7
   */
  seed?: number;
  /**
   * How far the edge moves for each px of a drag: 1 follows the hand exactly.
   * @default 1
   */
  dragPull?: number;
  /**
   * How bright the streaks of light along the glass are.
   * @default 0.6
   */
  shine?: number;
  /**
   * How large the titles are.
   * @default 1
   */
  titleSize?: number;
  /**
   * How much of the slide's height its image takes.
   * @default 0.6
   */
  imageSize?: number;
  /**
   * The ground of each slide that names none of its own.
   * @default "chart-1"
   */
  groundColor?: ColorToken | CssColor;
  /**
   * The colour of the titles.
   * @default "foreground"
   */
  titleColor?: ColorToken | CssColor;
  /**
   * Holds it where it is, and stops it turning by itself.
   * @default false
   */
  paused?: boolean;
}

/** What the change draws, with every prop filled in. */
export interface ImageMorphLook {
  transition: NonNullable<ImageMorphProps["transition"]>;
  duration: number;
  strength: number;
  scale: number;
  fringe: number;
  idleDrift: number;
  seed: number;
  dragPull: number;
  shine: number;
  index: number;
  count: number;
  loop: boolean;
  /** 1 when it turns to the next slide, -1 to the one before. */
  way: number;
}
