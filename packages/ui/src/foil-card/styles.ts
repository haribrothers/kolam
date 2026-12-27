import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const foilCardStyles = tv({
  slots: {
    root: "relative max-w-full [perspective:var(--perspective,1000px)]",
    // Tilts as one: the shadow, the focus ring, and the two sides that turn inside it.
    plane: [
      "group/foil relative select-none outline-none [border-radius:var(--foil-radius)] [transform-style:preserve-3d]",
      "data-moving:will-change-transform",
    ],
    // The look's own shadow stays under the card; as the card rises, a soft one leaves it.
    shadow: [
      "pointer-events-none absolute inset-0 [border-radius:inherit] shadow-[shadow:var(--card-shadow,var(--shadow-overlay))] [transform:translateZ(-1px)]",
      "before:absolute before:inset-3 before:rounded-[inherit] before:bg-media-ground before:opacity-[calc(var(--foil-on)*0.32)] before:blur-xl before:content-['']",
      "before:[transform:translate(calc(var(--foil-tx)*-14px),calc(var(--foil-on)*16px_+_var(--foil-ty)*-10px))]",
      "contrast-more:before:hidden forced-colors:before:hidden [[data-theme=high-contrast]_&]:before:hidden",
    ],
    ring: "pointer-events-none absolute inset-0 [border-radius:inherit] [transform:translateZ(1px)] group-focus-visible/foil:shadow-focus-ring",
    turn: "absolute inset-0 [border-radius:inherit] [transform-style:preserve-3d]",
    face: "absolute inset-0 gap-0 overflow-hidden p-0 [backface-visibility:hidden] [border-radius:inherit]",
    inner:
      "absolute isolate flex flex-col overflow-hidden [border-radius:max(0px,calc(var(--foil-radius)-var(--foil-frame)))] [inset:var(--foil-frame)]",
    layer: "pointer-events-none absolute inset-0",
    // The text always sits on the card's own opaque surface, never on the foil.
    plate: "relative z-20 flex bg-surface",
    ink: "text-[color-mix(in_oklab,var(--muted-foreground)_72%,var(--foreground))] text-sm",
    name: "font-semibold text-foreground text-xl leading-tight tracking-tight",
    over: "absolute top-3 end-3 z-30 bg-surface",
    status: "sr-only",
  },
  variants: {
    still: {
      false: { turn: "transition-transform duration-(--duration-slower) ease-in-out" },
    },
    side: { front: {}, back: { face: "[transform:rotateY(180deg)]" } },
    turned: { true: { turn: "[transform:rotateY(180deg)]" } },
  },
});

/** What a card says and shows. */
export interface FoilCardContent {
  /** Whose card it is, or what the art is called. */
  name: string;
  /** A line under the name. */
  role?: string;
  /** profile: a short name under the role, such as an address on a network. */
  handle?: string;
  /** pass: what the pass is for, at its top. */
  badge?: string;
  /** pass: the pass's number. */
  number?: string;
  /** profile and pass: a short word such as "Available". */
  status?: string;
  /** profile and pass: the address of a portrait. Without one the name's first letters show. */
  portrait?: string;
  /** art: the address of the picture. */
  art?: string;
  /** profile: a button or a link at the end of the card. */
  action?: ReactNode;
}

export interface FoilCardLook {
  /**
   * What kind of card it is: a person's, a picture, or an entry pass.
   * @default "profile"
   */
  layout?: "profile" | "art" | "pass";
  /**
   * The pattern pressed into the foil.
   * @default "zari"
   */
  pattern?: "zari" | "kolam" | "pulli" | "petals" | "peacock" | "ripples" | "plain";
  /**
   * The foil's colours, from the theme.
   * @default "gold"
   */
  palette?: "gold" | "spectrum" | "accent" | "silver" | "custom";
  /**
   * custom: the first colour, a theme colour or any CSS colour.
   * @default "chart-2"
   */
  foilColor1?: ColorToken | CssColor;
  /**
   * custom: the second colour.
   * @default "chart-3"
   */
  foilColor2?: ColorToken | CssColor;
  /**
   * What the pattern is made of: coloured foil, brushed metal that reflects, or glitter.
   * @default "foil"
   */
  finish?: "foil" | "mirror" | "glitter";
  /**
   * How strong the foil is, 0 to 1.
   * @default 0.85
   */
  intensity?: number;
  /**
   * How large the pattern is.
   * @default 1
   */
  patternScale?: number;
  /**
   * How strong the light that follows the pointer is, 0 to 1.
   * @default 0.35
   */
  glare?: number;
  /**
   * How much the frame sparkles, 0 to 1.
   * @default 0.4
   */
  edgeSparkle?: number;
  /**
   * How wide the foil frame is, in px.
   * @default 6
   */
  frame?: number;
  /**
   * art: keeps the foil off the middle of the picture.
   * @default true
   */
  foilThroughArt?: boolean;
  /**
   * The card turns to face the pointer.
   * @default true
   */
  tilt?: boolean;
  /**
   * The most it tilts, in degrees.
   * @default 12
   */
  maxTilt?: number;
  /**
   * How much larger it gets under the pointer.
   * @default 1.03
   */
  hoverLift?: number;
  /**
   * How far the content floats above the foil, 0 to 1.
   * @default 0.5
   */
  parallax?: number;
  /**
   * The light wanders by itself while nobody holds the card.
   * @default true
   */
  idleShimmer?: boolean;
  /**
   * The look's shadow under the card.
   * @default true
   */
  shadow?: boolean;
  /**
   * How wide the card is, in px. It is narrower where there is less room.
   * @default 320
   */
  width?: number;
  /**
   * How round the corners are, in px. Left at 18 it follows the look's card corners.
   * @default 18
   */
  radius?: number;
  /**
   * The card has a back, which Enter or its button turns to.
   * @default true
   */
  back?: boolean;
  /**
   * A light sweeps across the card when it first shows.
   * @default true
   */
  intro?: boolean;
}

export interface FoilCardProps
  extends FoilCardContent,
    FoilCardLook,
    Omit<ComponentProps<"div">, "role" | "children" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "zari"
   */
  preset?: "zari" | "festival" | "silver-pass" | "pulli-glitter" | "peacock" | "temple-brass";
  /**
   * mirror: what the metal reflects, the address of an image or of a video, which plays muted and
   * over again. Without it a drawn room is reflected. A camera is never used.
   */
  reflection?: string | { video: string };
  /** The name of the button that turns the card over. */
  turnLabel?: string;
  /** Called when the card is turned, with whether its back shows. */
  onTurn?: (back: boolean) => void;
}

export const foilCardDefaults = {
  layout: "profile",
  pattern: "zari",
  palette: "gold",
  foilColor1: "chart-2",
  foilColor2: "chart-3",
  finish: "foil",
  intensity: 0.85,
  patternScale: 1,
  glare: 0.35,
  edgeSparkle: 0.4,
  frame: 6,
  foilThroughArt: true,
  tilt: true,
  maxTilt: 12,
  hoverLift: 1.03,
  parallax: 0.5,
  idleShimmer: true,
  shadow: true,
  width: 320,
  radius: 18,
  back: true,
  intro: true,
} as const satisfies Required<FoilCardLook>;

/** The least and the most of each number that isn't a share from 0 to 1. */
export const foilCardLimits: Readonly<Record<string, readonly [number, number]>> = {
  patternScale: [0.5, 2.5],
  frame: [0, 16],
  maxTilt: [0, 25],
  hoverLift: [1, 1.1],
  width: [160, 480],
  radius: [0, 32],
};

/** How a card is held: which way it leans, and where the light is, 0 to 1. */
export interface FoilLight {
  x: number;
  y: number;
  lx: number;
  ly: number;
  on: number;
}
