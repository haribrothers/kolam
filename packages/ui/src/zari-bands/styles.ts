import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const zariBandsStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none! absolute inset-0 -z-10",
    canvas: "block size-full select-none",
    fallback: "absolute inset-0 overflow-hidden [container-type:size]",
    cloth: "absolute top-1/2 left-1/2 flex w-[150cqmax] flex-col",
    band: "w-full shrink-0",
  },
});

export interface ZariBandsProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "temple-silk"
   */
  preset?: "temple-silk" | "wedding-zari" | "satin" | "copper" | "moonlit";
  /** How wide each band is, in px: 24 to 400. */
  bandWidth?: number;
  /** How far the bands slant from level, in degrees: 0 to 180. */
  angle?: number;
  /** The space between two bands, in px: 0 to 40. */
  gap?: number;
  /** How far each band tips on its own axis: 0 to 1. */
  turn?: number;
  /** How long one ripple is along a band, in px: 40 to 800. */
  rippleLength?: number;
  /** How deep the ripples are: 0 to 3. */
  rippleDepth?: number;
  /** Picks the arrangement of the ripples. The same seed always gives the same one. */
  seed?: number;
  /** How bright the highlights are: 0 to 4. */
  sheen?: number;
  /** How sharp the highlights are: 0 is satin, 1 is polished. */
  crispness?: number;
  /** How much of the second colour glows from behind: 0 to 1. */
  backLight?: number;
  /** How much soft light hangs round the highlights: 0 to 2. */
  glow?: number;
  /** How much film grain there is: 0 to 1. */
  grain?: number;
  /** The colour of the light on the bands: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The colour of the light behind them. */
  color2?: ColorToken | CssColor;
  /** What is painted behind the bands. */
  ground?: "transparent" | ColorToken | CssColor;
  /** How solid the whole drawing is. */
  opacity?: number;
  /** How fast the ripples move: 0 to 3. */
  speed?: number;
  /** Holds it where it is. */
  paused?: boolean;
  /** The light slides along the bands after the pointer. */
  followPointer?: boolean;
  /** How strongly it answers the pointer: 0 to 2. */
  pointerPull?: number;
  /** How far it fades out toward the edges of the box: 0 to 1. */
  edgeFade?: number;
  /** The light sweeps in across the bands once, when it first shows. */
  entrance?: boolean;
  /** How far it is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the bands take to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything the drawing is told, with every prop filled in. */
export type ZariBandsLook = Required<
  Omit<
    ZariBandsProps,
    | Exclude<keyof ComponentProps<"div">, "color">
    | "preset"
    | "paused"
    | "quietZone"
    | "quietPadding"
    | "quietFeather"
    | "quietShape"
  >
>;

/** The colours the bands are drawn in, as CSS values. */
export const zariBandsColors = ({ color, color2 }: ZariBandsLook): string[] =>
  [color, color2].map(tokenColor);

/** One band of the still version, for a browser that can't draw them: its light starts elsewhere. */
export const zariBandsStill = (look: ZariBandsLook, index: number): CSSProperties => {
  const [light = "", back = ""] = zariBandsColors(look);
  const part = (color: string, share: number) =>
    `color-mix(in oklab, ${color} ${Math.round(Math.min(1, share) * 100)}%, transparent)`;
  const long = look.rippleLength * (1.1 + 0.5 * Math.sin(index * 2.4));
  const bright = 0.28 * look.sheen;
  const soft = 14 * (1 - look.crispness);
  return {
    height: look.bandWidth,
    marginBottom: look.gap,
    opacity: look.opacity,
    backgroundImage: [
      `linear-gradient(to bottom, transparent 70%, ${part("black", 0.4)})`,
      `linear-gradient(90deg, transparent 20%, ${part(back, look.backLight * 0.5)} 55%, transparent 85%)`,
      `repeating-linear-gradient(90deg, transparent 0 ${24 - soft}%, ${part(light, bright)} 30%, ${part(light, bright * 1.8)} 36%, transparent ${40 + soft}% 100%)`,
    ].join(", "),
    backgroundSize: `auto, auto, ${Math.round(long * 1.6)}px 100%`,
    backgroundPosition: `0 0, 0 0, ${Math.round((index * 0.618 * long * 2.6) % 2000)}px 0`,
  };
};
