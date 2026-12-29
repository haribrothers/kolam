import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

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
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
    still: "absolute inset-0",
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

/** What only a lens uses, and what each is when neither the props nor the preset say. */
export const pulliLensDefaults = {
  lens: "none",
  arrangement: "grid",
  dotGap: 14,
  lensSize: 240,
  lensStrength: 1,
  twist: 0,
  glow: 0.6,
  glowSize: 1,
  glowColor: "accent",
  color1: "accent",
  color2: "chart-5",
  colorAngle: 30,
  restOpacity: 0.6,
  waveHeight: 0,
  sparkle: false,
  holdToZoom: true,
} as const satisfies Partial<PulliFieldProps>;

/** How every lens is drawn and answers. It glides after the pointer rather than sticking to it. */
export const pulliLensWays = {
  quality: "high",
  opacity: 1,
  followPointer: true,
  pointerPull: 1,
  catchUp: 0.16,
  entrance: true,
} as const;

/** The settings a lens draws with. */
export type PulliFieldLook = Required<Pick<PulliFieldProps, keyof typeof pulliLensDefaults>> &
  typeof pulliLensWays & {
    dotSize: number;
    /** How fast it wanders and its waves run. */
    speed: number;
    clickEffect: boolean;
  };

/**
 * The field under its lens without WebGL2: a layer of light, one of small dots with room left for
 * the lens, and one of larger dots under it.
 */
export const pulliLensStill = (look: PulliFieldLook): CSSProperties[] => {
  const [first, second, light] = [look.color1, look.color2, look.glowColor].map(tokenColor);
  const at = "at 72% 50%";
  const size = `min(${look.lensSize}px, 45cqmin)`;
  const dots = (times: number, part: string, color: string): CSSProperties => {
    const radius = (look.dotSize * times) / 2;
    return {
      backgroundImage: color,
      maskImage: `radial-gradient(circle, black ${radius}px, transparent ${radius + 0.5}px), radial-gradient(circle ${size} ${at}, ${part})`,
      maskSize: `${Math.round(look.dotGap * times)}px ${Math.round(look.dotGap * times)}px, auto`,
      maskComposite: "intersect",
    };
  };
  return [
    {
      backgroundImage: `radial-gradient(circle ${size} ${at}, ${light}, transparent)`,
      opacity: look.glow * 0.4,
    },
    {
      ...dots(
        1,
        "transparent 70%, black",
        `linear-gradient(${look.colorAngle + 90}deg, ${first}, ${second})`,
      ),
      opacity: look.restOpacity,
    },
    dots(
      look.lens === "pinch" ? 0.7 : 1.6,
      "black 55%, transparent 70%",
      "linear-gradient(var(--foreground), var(--foreground))",
    ),
  ];
};

export interface PulliFieldProps extends ComponentProps<"div"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "courtyard"
   */
  preset?:
    | "courtyard"
    | "festival"
    | "rainfall"
    | "chalk-dust"
    | "crystal-bead"
    | "lotus-seeds"
    | "honeycomb-glass"
    | "rice-flour"
    | "stepwell"
    | "temple-whirl";
  /**
   * A lens over a fine field of dots, which follows the pointer: it spreads and swells the dots
   * under it, or draws them in. Without one the grid ripples in waves.
   * @default "none"
   */
  lens?: "none" | "magnify" | "pinch";
  /**
   * What each dot is drawn as. "shapes" takes turns between a dot, a square, a diamond and a triangle.
   * @default "pulli"
   */
  shape?: "pulli" | "line" | "slat" | "square" | "pixel" | "glyph" | "shapes";
  /**
   * The characters the "glyph" shape draws, one to a cell, over and over.
   * @default "+×○"
   */
  glyphs?: string;
  /**
   * Dots across.
   * @default 15
   */
  columns?: number;
  /**
   * Dots down.
   * @default 9
   */
  rows?: number;
  /**
   * How large each resting dot is, in px: 2 to 12. A dot never grows larger than its cell.
   * @default 6
   */
  dotSize?: number;
  /**
   * The colour of the resting dots: a theme colour, or any CSS colour.
   * @default "faint-foreground"
   */
  dotColor?: "faint-foreground" | "muted-foreground" | "border" | ColorToken | CssColor;
  /**
   * Waves that ripple out from the centre, or dots that light up here and there.
   * @default "wave"
   */
  effect?: "wave" | "stipple";
  /**
   * How fast the waves travel outward.
   * @default "normal"
   */
  waveSpeed?: "slow" | "normal" | "fast";
  /**
   * The colour the dots light up in as a wave passes: a theme colour, or any CSS colour.
   * @default "accent"
   */
  crest?: ColorToken | CssColor;
  /**
   * With a lens: how far apart the dots are, in px: 8 to 40.
   * @default 14
   */
  dotGap?: number;
  /**
   * With a lens: how the dots are laid out.
   * @default "grid"
   */
  arrangement?: "grid" | "hexagon" | "spiral" | "scatter";
  /**
   * How far the lens reaches from its middle, in px: 80 to 480. It never outgrows the box.
   * @default 240
   */
  lensSize?: number;
  /**
   * How strongly the lens bends the field: 0.2 to 2.
   * @default 1
   */
  lensStrength?: number;
  /**
   * How far the lens turns the dots round its middle, in degrees: -180 to 180.
   * @default 0
   */
  twist?: number;
  /**
   * How much light the lens throws on the dots and the ground under it: 0 to 1.
   * @default 0.6
   */
  glow?: number;
  /**
   * How far that light reaches, as a share of the lens: 0.3 to 2.
   * @default 1
   */
  glowSize?: number;
  /**
   * The colour of that light: a theme colour, or any CSS colour.
   * @default "accent"
   */
  glowColor?: ColorToken | CssColor;
  /**
   * With a lens: the dots' colour at one corner, a theme colour or any CSS colour.
   * @default "accent"
   */
  color1?: ColorToken | CssColor;
  /**
   * With a lens: the dots' colour at the corner across from it.
   * @default "chart-5"
   */
  color2?: ColorToken | CssColor;
  /**
   * The way the colours run, in degrees: 0 is from left to right, 90 from top to bottom.
   * @default 30
   */
  colorAngle?: number;
  /**
   * With a lens: how much of the dots away from it shows, 0.1 to 1.
   * @default 0.6
   */
  restOpacity?: number;
  /**
   * With a lens: how high the waves that run through the dots are, in px: 0 to 24.
   * @default 0
   */
  waveHeight?: number;
  /**
   * With a lens: the dots twinkle, each at its own pace.
   * @default false
   */
  sparkle?: boolean;
  /**
   * Press and hold to look closer.
   * @default true
   */
  holdToZoom?: boolean;
  /**
   * Holds the field at the moment it is at.
   * @default false
   */
  paused?: boolean;
  /**
   * A click sends a ring out from where it lands.
   * @default false
   */
  clickRipple?: boolean;
  /**
   * How far the dots are softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected.
   * @default "soft"
   */
  quietZone?: "soft" | "clear" | "off";
  /**
   * How far the quiet zone reaches past the marked content, in px: 0 to 96.
   * @default 16
   */
  quietPadding?: number;
  /**
   * How far the dots take to come back to full strength, in px: 0 to 240.
   * @default 80
   */
  quietFeather?: number;
  /**
   * The quiet zone's outline.
   * @default "ellipse"
   */
  quietShape?: "ellipse" | "box";
}
