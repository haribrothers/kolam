import type { ComponentProps, CSSProperties, Ref } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

/** The box, and a way to splash its water: at a point in px from its top left corner, or the middle. */
export type WaterRangoliHandle = HTMLDivElement & {
  splash(point?: { x: number; y: number }): void;
};

export const waterRangoliStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full",
    fallback: "absolute inset-0 [container-type:size]",
    drawing: "absolute inset-0 size-full",
  },
});

/** `style` picks the look here, so the box takes its inline styles from a class instead. */
export interface WaterRangoliProps extends Omit<ComponentProps<"div">, "style" | "ref"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "temple-tank"
   */
  preset?:
    | "temple-tank"
    | "holi"
    | "indigo-dye"
    | "lamp-oil"
    | "brass-vessel"
    | "summer-road"
    | "lodestone";
  /** The look: loose powder, a misty glow, powder pulled into spikes, molten colour, a mirror finish or a heat shimmer. */
  style?: "powder" | "ether" | "magnetic" | "molten" | "chrome" | "heat";
  /** How fine the water is worked out. A touch screen gets one step less. */
  quality?: "medium" | "low" | "high";
  /** The rangoli's line: a theme colour, or any CSS colour. */
  color1?: ColorToken | CssColor;
  /** The rangoli's dots. */
  color2?: ColorToken | CssColor;
  /** The band of colour along its line, and the water. */
  color3?: ColorToken | CssColor;
  /** Keeps each powder its own colour, colours by how fast the water moves, or slowly moves the colours round. */
  colorUse?: "order" | "speed" | "shift";
  /** How much the powder glows. */
  glow?: number;
  /** How much light and shade the surface has. */
  shading?: number;
  /** How grainy the powder is. */
  grain?: number;
  /** How solid the whole drawing is. */
  opacity?: number;
  /** How thick the water is: 0 thin, 1 like oil. */
  thickness?: number;
  /** How long the powder and the movement last. */
  persistence?: number;
  /** How tightly it curls. */
  swirl?: number;
  /** Where the water slowly drifts. */
  drift?: "around" | "down" | "up" | "left" | "right" | "none";
  /** How fast it drifts. */
  driftSpeed?: number;
  /** The water stirs itself while the pointer rests. */
  autoStir?: boolean;
  /** How hard it stirs itself. */
  autoStrength?: number;
  /** The pointer pushes the water. */
  stir?: boolean;
  /** How hard the pointer pushes. */
  force?: number;
  /** How wide a stretch of water it pushes. */
  brushSize?: number;
  /** How long the push goes on after the pointer. */
  momentum?: number;
  /** A click opens a splash of powder. */
  clickSplash?: boolean;
  /** How wide a splash opens. */
  splashSize?: number;
  /** The pointer leaves powder behind. */
  addPowder?: boolean;
  /** A rangoli settles on the water, a bloom of rings opens from the middle, or the powder lies there from the start. */
  intro?: "rangoli" | "bloom" | "none";
  /** Picks the rangoli. The same seed always lays the same one. */
  seed?: number;
  /** The box, with `splash(point?)` to splash the water from a button. */
  ref?: Ref<WaterRangoliHandle>;
  /** How far the powder is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the powder takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type WaterRangoliLook = Required<
  Pick<
    WaterRangoliProps,
    | "style"
    | "quality"
    | "color1"
    | "color2"
    | "color3"
    | "colorUse"
    | "glow"
    | "shading"
    | "grain"
    | "opacity"
    | "thickness"
    | "persistence"
    | "swirl"
    | "drift"
    | "driftSpeed"
    | "autoStir"
    | "autoStrength"
    | "stir"
    | "force"
    | "brushSize"
    | "momentum"
    | "clickSplash"
    | "splashSize"
    | "addPowder"
    | "intro"
    | "seed"
  >
>;

/** The colours in use, as CSS values. */
export const waterRangoliColors = ({ color1, color2, color3 }: WaterRangoliLook) =>
  [color1, color2, color3].map(tokenColor);

/** A wash of the colours under the still drawing. */
export const waterRangoliStill = (look: WaterRangoliLook): CSSProperties => ({
  backgroundImage: waterRangoliColors(look)
    .map(
      (color, index) =>
        `radial-gradient(ellipse 45cqw 50cqh at ${38 + index * 12}% ${[42, 58, 50][index]}%, color-mix(in oklab, ${color} 14%, transparent), transparent)`,
    )
    .join(", "),
});
