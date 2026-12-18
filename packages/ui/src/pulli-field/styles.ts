import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

/** A dot at rest, and a dot lit by a wave: the crest colour, and larger. */
const restingDot = "{background-color:var(--k-dot,var(--faint-foreground));transform:scale(1)}";
const litDot = "{background-color:var(--k-crest,var(--accent));transform:scale(1.6)}";

/**
 * One wave passing a dot, then rest until the next. A click's ring lights each dot once; it has
 * two names for the same movement, so a second click starts it again.
 */
export const pulliKeyframes = [
  `@keyframes kolam-pulli{0%,24%,100%${restingDot}12%${litDot}}`,
  `@keyframes kolam-pulli-tap-a{0%,100%${restingDot}40%${litDot}}`,
  `@keyframes kolam-pulli-tap-b{0%,100%${restingDot}40%${litDot}}`,
].join("");

export const pulliFieldStyles = tv({
  slots: {
    root: "group/pulli relative isolate overflow-hidden",
    grid: [
      "pointer-events-none absolute inset-0 -z-10 grid place-items-center [container-type:size]",
      "grid-cols-[repeat(var(--k-columns),minmax(0,1fr))] grid-rows-[repeat(var(--k-rows),minmax(0,1fr))]",
    ],
    dot: [
      "block bg-[color:var(--k-dot,var(--faint-foreground))] opacity-(--k-quiet,1)",
      // One cycle is two loops long at normal speed. The wave speed stretches or shortens it.
      "animate-[kolam-pulli_calc(var(--duration-loop)*2*var(--k-wave,1))_var(--ease-in-out)_infinite]",
      // A click's ring runs over the waves, reaching each dot in turn.
      "group-data-[tap=a]/pulli:animate-[kolam-pulli_calc(var(--duration-loop)*2*var(--k-wave,1))_var(--ease-in-out)_infinite,kolam-pulli-tap-a_var(--duration-slower)_var(--ease-in-out)]",
      "group-data-[tap=b]/pulli:animate-[kolam-pulli_calc(var(--duration-loop)*2*var(--k-wave,1))_var(--ease-in-out)_infinite,kolam-pulli-tap-b_var(--duration-slower)_var(--ease-in-out)]",
      "[animation-delay:var(--k-wait),calc(var(--duration-fast)*var(--k-tap,0)/2)]",
      "group-data-paused/pulli:[animation-play-state:paused]",
      // The still frame: every dot at rest.
      "group-data-still/pulli:animate-none motion-reduce:animate-none",
    ],
  },
  variants: {
    // The dot size, but never so large that a dot outgrows its cell at the crest (1.6×).
    shape: {
      pulli: {
        dot: "aspect-square w-[min(var(--k-dot-size,6px),100cqw/var(--k-columns)/1.6,100cqh/var(--k-rows)/1.6)] rounded-full",
      },
      line: {
        dot: "h-[min(var(--k-dot-size,6px)*3,100cqh/var(--k-rows)/1.6)] w-[max(1px,var(--k-dot-size,6px)/4)] rounded-full",
      },
      slat: {
        dot: "h-[min(var(--k-dot-size,6px)/2,100cqh/var(--k-rows)/1.6)] w-[min(var(--k-dot-size,6px)*3,100cqw/var(--k-columns)/1.6)]",
      },
      square: {
        dot: "aspect-square w-[min(var(--k-dot-size,6px),100cqw/var(--k-columns)/1.6,100cqh/var(--k-rows)/1.6)]",
      },
      // Squares that fill their cells and switch on and off in steps.
      pixel: {
        dot: "aspect-square w-[min(var(--k-dot-size,6px)*2,100cqw/var(--k-columns)/1.6,100cqh/var(--k-rows)/1.6)] [animation-timing-function:steps(2,end)]",
      },
      // The character is cut out of the dot's colour, so it lights up like any other dot.
      glyph: {
        dot: "bg-clip-text font-mono text-[length:min(var(--k-dot-size,6px)*2.5,100cqw/var(--k-columns)/1.6,100cqh/var(--k-rows)/1.6)] text-transparent leading-none",
      },
      shapes: {
        dot: "aspect-square w-[min(var(--k-dot-size,6px)*1.5,100cqw/var(--k-columns)/1.6,100cqh/var(--k-rows)/1.6)]",
      },
    },
    effect: {
      // Each ring starts --duration-fast after the one inside it, so the waves ripple outward.
      wave: {
        dot: "[--k-wait:calc(var(--duration-fast)*var(--k-ring)*var(--k-wave,1))]",
      },
      // Each dot lights at a moment of its own, like powder falling dot by dot.
      stipple: {
        dot: "[--k-wait:calc(var(--duration-loop)*-2*var(--k-moment)*var(--k-wave,1))]",
      },
    },
    // A touch screen leaves out every second dot, as on a draughtboard, so it draws half.
    spare: { true: { dot: "pointer-coarse:invisible pointer-coarse:animate-none" } },
  },
  defaultVariants: { shape: "pulli", effect: "wave" },
});

/** The forms `shape="shapes"` takes in turn: a dot, a square, a diamond and a triangle. */
export const pulliForms = [
  "rounded-full",
  "",
  "[clip-path:polygon(50%_0,100%_50%,50%_100%,0_50%)]",
  "[clip-path:polygon(50%_0,100%_100%,0_100%)]",
] as const;

/** How long a wave takes at each speed, as a share of the normal time. */
export const pulliWaveSpeeds: Record<NonNullable<PulliFieldProps["waveSpeed"]>, number> = {
  slow: 1.5,
  normal: 1,
  fast: 0.5,
};

/** The sizes a resting dot takes, in px. */
export const pulliDotSizes = { min: 2, max: 12 } as const;

/** How many rings out from the middle a dot is: a wave reaches it that much later. */
export const pulliRing = (index: number, columns: number, rows: number): number =>
  Math.round(
    Math.hypot((index % columns) - (columns - 1) / 2, Math.floor(index / columns) - (rows - 1) / 2),
  );

/** A dot's own moment in the cycle, 0 to 1: scattered, and the same on every render. */
export const pulliMoment = (index: number): number => {
  let hash = Math.imul(index + 1, 0x9e3779b1);
  hash = Math.imul(hash ^ (hash >>> 15), 0x85ebca6b);
  return (((hash ^ (hash >>> 13)) >>> 0) % 1000) / 1000;
};

export interface PulliFieldProps extends ComponentProps<"div"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "courtyard"
   */
  preset?: "courtyard" | "festival" | "rainfall" | "chalk-dust";
  /** What each dot is drawn as. "shapes" takes turns between a dot, a square, a diamond and a triangle. */
  shape?: "pulli" | "line" | "slat" | "square" | "pixel" | "glyph" | "shapes";
  /** The characters the "glyph" shape draws, one to a cell, over and over. */
  glyphs?: string;
  /** Dots across. */
  columns?: number;
  /** Dots down. */
  rows?: number;
  /** How large each resting dot is, in px: 2 to 12. A dot never grows larger than its cell. */
  dotSize?: number;
  /** The colour of the resting dots: a theme colour, or any CSS colour. */
  dotColor?: "faint-foreground" | "muted-foreground" | "border" | ColorToken | CssColor;
  /** Waves that ripple out from the centre, or dots that light up here and there. */
  effect?: "wave" | "stipple";
  /** How fast the waves travel outward. */
  waveSpeed?: "slow" | "normal" | "fast";
  /** The colour the dots light up in as a wave passes: a theme colour, or any CSS colour. */
  crest?: ColorToken | CssColor;
  /** A click sends a ring out from where it lands. */
  clickRipple?: boolean;
  /** How far the dots are softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the dots take to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}
