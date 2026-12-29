import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const glowCardStyles = tv({
  slots: {
    root: "group/glow relative isolate overflow-hidden rounded-card border border-border bg-surface",
    layer:
      "pointer-events-none absolute inset-0 -z-10 transition-opacity duration-(--duration-slow) ease-standard",
    canvas: "block size-full select-none",
  },
  variants: {
    light: {
      soft: {
        root: [
          // The glow, centred until the pointer moves it: the glow colour mixed down to its
          // intensity, fading out at the glow size.
          "before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:content-['']",
          "before:[background-image:radial-gradient(circle_at_var(--k-x,50%)_var(--k-y,50%),var(--k-glow),transparent_var(--k-glow-size))]",
          "before:opacity-0 before:transition-opacity before:duration-(--duration-base) before:ease-standard",
          // It shows under the pointer and while focus is inside, so the keyboard sees it too.
          "hover:before:opacity-100 focus-within:before:opacity-100",
        ],
      },
      pulli: {},
    },
  },
  defaultVariants: { light: "soft" },
});

/** The glow's strength is kept to this range, so text on the card keeps 4.5:1. */
export const glowIntensity = { min: 0.1, max: 0.35 } as const;

export interface GlowCardProps extends ComponentProps<"div"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "lamp"
   */
  preset?:
    | "lamp"
    | "ember"
    | "moonrise"
    | "rangoli-powder"
    | "mica-dust"
    | "festival-tiles"
    | "firefly-grove";
  /**
   * A soft glow, or tiny pulli dots that open over the card in a wave and twinkle.
   * @default "soft"
   */
  light?: "soft" | "pulli";
  /**
   * How far the glow reaches, as a percentage of the card: 30 to 90.
   * @default 60
   */
  glowSize?: number;
  /**
   * How strong the glow is at its centre: 0.1 to 0.35.
   * @default 0.2
   */
  intensity?: number;
  /**
   * The colour of the glow: a theme colour, or any CSS colour.
   * @default "accent"
   */
  glow?: ColorToken | CssColor;
  /**
   * pulli: what each dot is drawn as.
   * @default "circle"
   */
  dotShape?: "circle" | "square" | "diamond";
  /**
   * pulli: how large a dot is, in px: 1 to 6.
   * @default 2
   */
  dotSize?: number;
  /**
   * pulli: how far apart the dots are, in px: 4 to 20.
   * @default 6
   */
  dotGap?: number;
  /**
   * pulli: where the dots spread from: the middle, or where the pointer came in.
   * @default "center"
   */
  from?: "center" | "pointer";
  /**
   * pulli: what opens the dots. Keyboard focus inside the card opens them too.
   * @default "hover"
   */
  trigger?: "hover" | "click" | "always";
  /**
   * pulli: how long the wave takes to cross the card, in seconds: 0.2 to 3.
   * @default 0.8
   */
  spreadTime?: number;
  /**
   * pulli: how much each dot brightens and dims, at its own pace: 0 to 1.
   * @default 0.7
   */
  twinkle?: number;
  /**
   * pulli: how much the dots near the pointer swell and brighten: 0 to 1.
   * @default 0.6
   */
  swell?: number;
  /**
   * pulli: how far the dots are kept off the middle of the card: 0 to 1.
   * @default 0
   */
  middleFade?: number;
  /**
   * pulli: the dots' first colour: a theme colour, or any CSS colour.
   * @default "accent"
   */
  color1?: "muted-foreground" | ColorToken | CssColor;
  /**
   * pulli: the dots' second colour.
   * @default "chart-4"
   */
  color2?: "muted-foreground" | ColorToken | CssColor;
  /**
   * pulli: the dots' third colour.
   * @default "chart-5"
   */
  color3?: "muted-foreground" | ColorToken | CssColor;
  /**
   * pulli: a click sends a ring of brighter dots outward.
   * @default true
   */
  clickEffect?: boolean;
}

/** What each setting is when neither the props nor the preset say. */
export const glowCardDefaults = {
  light: "soft",
  glowSize: 60,
  intensity: 0.2,
  glow: "accent",
  dotShape: "circle",
  dotSize: 2,
  dotGap: 6,
  from: "center",
  trigger: "hover",
  spreadTime: 0.8,
  twinkle: 0.7,
  swell: 0.6,
  middleFade: 0,
  color1: "accent",
  color2: "chart-4",
  color3: "chart-5",
  clickEffect: true,
} as const satisfies GlowCardProps;

/** How the pulli dots are always drawn and answer. */
export const pulliWays = {
  quality: "high",
  speed: 1,
  opacity: 1,
  seed: 108,
  // How much light spills from each dot.
  glow: 0.35,
  followPointer: true,
  pointerPull: 1,
  entrance: false,
} as const;

/** The card's settings. */
export type GlowCardLook = Required<Pick<GlowCardProps, keyof typeof glowCardDefaults>>;

/** What the pulli dots draw with. */
export type GlowCardDots = Omit<GlowCardLook, "glow"> &
  typeof pulliWays & {
    open: boolean;
    /** The colour of the faint light under them. */
    lamp: NonNullable<GlowCardProps["glow"]>;
    /** Where the wave starts or ends, as shares of the card's width and height. */
    at: readonly [number, number];
  };

/** The dots without WebGL2: a still sheet of them in the first colour. */
export const pulliStill = (look: GlowCardLook): CSSProperties => ({
  backgroundImage: `linear-gradient(120deg, ${[look.color1, look.color2, look.color3].map(tokenColor).join(", ")})`,
  maskImage: `radial-gradient(circle, black ${look.dotSize / 2}px, transparent ${look.dotSize / 2 + 0.5}px)`,
  maskSize: `${look.dotGap}px ${look.dotGap}px`,
  maskPosition: "center",
});
