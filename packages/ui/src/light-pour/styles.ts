import type { ComponentProps, CSSProperties, RefObject } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const lightPourStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
    fallback: "absolute inset-0",
  },
});

export interface LightPourProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "jharokha"
   */
  preset?: "jharokha" | "gold-leaf" | "moonbeam" | "kumkum-dusk" | "monsoon-mist";
  /**
   * The card the light falls on. Without it, the light finds an element marked
   * `data-light-target` inside, and with neither it lands at `landing`.
   */
  target?: RefObject<HTMLElement | null>;
  /**
   * The colour of the beam's glow and of the light it pours.
   * @default "accent"
   */
  color?: ColorToken | CssColor;
  /**
   * The colour of the hot middle of the beam and of the line along the card.
   * @default "foreground"
   */
  color2?: ColorToken | CssColor;
  /**
   * How bright the light is.
   * @default 1
   */
  brightness?: number;
  /**
   * How wide the beam is.
   * @default 1
   */
  beamWidth?: number;
  /**
   * Where the beam falls, as a share of the width.
   * @default 0.6
   */
  position?: number;
  /**
   * How far down it lands when there is no card, 0 at the top to 1 at the foot of the box.
   * @default 1
   */
  landing?: number;
  /**
   * How wide the beam flares just above the card.
   * @default 1
   */
  flare?: number;
  /**
   * How far the light runs along the card's top before it fades.
   * @default 1
   */
  spread?: number;
  /**
   * How much light pours over the corners and down the sides.
   * @default 0.6
   */
  spill?: number;
  /**
   * How far it fades toward the edges of the box, 0 to 1.
   * @default 0
   */
  edgeFade?: number;
  /**
   * How much of it shows over the ground.
   * @default 1
   */
  opacity?: number;
  /**
   * The soft haze round the beam and the splash.
   * @default 0.5
   */
  haze?: number;
  /**
   * How many glittering specks drift in the light.
   * @default 1
   */
  specks?: number;
  /**
   * How strong the fine lines that flow along the splash are.
   * @default 1
   */
  streaks?: number;
  /**
   * The faint texture of dots in the glow.
   * @default 0.5
   */
  dotTexture?: number;
  /**
   * Film grain, 0 to 1.
   * @default 0.2
   */
  grain?: number;
  /**
   * Picks another arrangement of smoke, streaks and specks, 1 to 999.
   * @default 108
   */
  seed?: number;
  /**
   * How fast the light, smoke and specks flow. 0 stops them.
   * @default 1
   */
  flow?: number;
  /**
   * How much the light swells and settles, slowly.
   * @default 0.5
   */
  breathe?: number;
  /**
   * How many pixels it draws: fewer is lighter work.
   * @default "medium"
   */
  quality?: "medium" | "low" | "high";
  /**
   * Holds it at the moment it is at.
   * @default false
   */
  paused?: boolean;
  /**
   * The light, smoke and specks brighten round the pointer.
   * @default true
   */
  followPointer?: boolean;
  /**
   * How strongly it answers the pointer.
   * @default 1
   */
  pointerPull?: number;
  /**
   * How far round the pointer it answers.
   * @default 1
   */
  pointerSize?: number;
  /**
   * A picture that shows through in the light round the pointer. Empty shows none.
   * @default ""
   */
  revealSrc?: string;
  /**
   * How far round the pointer the picture shows.
   * @default 1
   */
  revealSize?: number;
  /**
   * How strongly the picture shows.
   * @default 0.6
   */
  revealOpacity?: number;
  /**
   * A click sends a brighter wave down the beam and over the card.
   * @default true
   */
  clickEffect?: boolean;
  /**
   * The beam drops and the light runs out along the edge when it first shows.
   * @default true
   */
  entrance?: boolean;
  /** How far it is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the light takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything a drawing is told, with every prop filled in. */
export type LightPourLook = Required<
  Omit<
    LightPourProps,
    | Exclude<keyof ComponentProps<"div">, "color">
    | "preset"
    | "target"
    | "paused"
    | "quietZone"
    | "quietPadding"
    | "quietFeather"
    | "quietShape"
  >
>;

/** What each prop is when neither it nor the preset sets it. */
export const lightPourDefaults: LightPourLook = {
  color: "accent",
  color2: "foreground",
  brightness: 1,
  beamWidth: 1,
  position: 0.6,
  landing: 1,
  flare: 1,
  spread: 1,
  spill: 0.6,
  edgeFade: 0,
  opacity: 1,
  haze: 0.5,
  specks: 1,
  streaks: 1,
  dotTexture: 0.5,
  grain: 0.2,
  seed: 108,
  flow: 1,
  breathe: 0.5,
  quality: "medium",
  followPointer: true,
  pointerPull: 1,
  pointerSize: 1,
  revealSrc: "",
  revealSize: 1,
  revealOpacity: 0.6,
  clickEffect: true,
  entrance: true,
};

/** The colours in use, as CSS values. */
export const lightPourColors = (look: LightPourLook): string[] => [
  tokenColor(look.color),
  tokenColor(look.color2),
];

/** The beam and the light along the foot of it, held still in CSS without WebGL2. */
export const lightPourStill = (look: LightPourLook): CSSProperties => {
  const [color = "", hot = ""] = lightPourColors(look);
  const x = `${(look.position * 100).toFixed(1)}%`;
  const wide = (1.2 * look.beamWidth).toFixed(2);
  return {
    background: [
      `linear-gradient(90deg, transparent calc(${x} - ${wide}px), ${hot} ${x}, transparent calc(${x} + ${wide}px)) top / 100% 62% no-repeat`,
      `radial-gradient(ellipse 4% 64% at ${x} 0%, color-mix(in oklab, ${color} 70%, transparent), transparent)`,
      `radial-gradient(ellipse ${(30 * look.spread).toFixed(0)}% 10% at ${x} 62%, color-mix(in oklab, ${hot} 60%, ${color}), transparent)`,
      `radial-gradient(ellipse ${(40 * look.spread).toFixed(0)}% 30% at ${x} 66%, color-mix(in oklab, ${color} ${(40 * look.spill + 20).toFixed(0)}%, transparent), transparent)`,
    ].join(", "),
    opacity: look.opacity * Math.min(1, look.brightness),
  };
};
