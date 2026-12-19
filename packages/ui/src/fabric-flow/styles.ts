import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const fabricFlowStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full",
    fallback: "absolute inset-0 [container-type:size]",
  },
});

/** `style` picks the look here, so the box takes its inline styles from a class instead. */
export interface FabricFlowProps extends Omit<ComponentProps<"div">, "style" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "silk-sari"
   */
  preset?:
    | "silk-sari"
    | "zari-satin"
    | "handloom-slats"
    | "gauze-curtain"
    | "ribbon-dance"
    | "peacock-shot";
  /** The cloth: soft folds, glossy satin, slats cut from it, sheer layers, bold bending stripes, or a weave that changes colour with the light. */
  style?: "sheen" | "satin" | "sliced" | "veil" | "bends" | "iridescent";
  /** How many folds fit in the box: higher is more and smaller. */
  scale?: number;
  /** Which way the folds run, in degrees. */
  angle?: number;
  /** How deep the folds are. */
  depth?: number;
  /** How brightly the folds catch the light. */
  shine?: number;
  /** The cloth's main colour: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The second colour it runs into. */
  color2?: ColorToken | CssColor;
  /** The third colour. */
  color3?: ColorToken | CssColor;
  /** How solid the cloth is. */
  strength?: number;
  /** How fast it moves. 0 stops it. */
  speed?: number;

  /** How far the cloth is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the cloth takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type FabricFlowLook = Required<
  Pick<
    FabricFlowProps,
    | "style"
    | "scale"
    | "angle"
    | "depth"
    | "shine"
    | "color"
    | "color2"
    | "color3"
    | "strength"
    | "speed"
  >
>;

/** The colours in use, as CSS values. */
export const fabricFlowColors = ({ color, color2, color3 }: FabricFlowLook) =>
  [color, color2, color3].map(tokenColor);

/** The drawing held still as CSS gradients, for a browser without WebGL2. */
export const fabricFlowStill = (look: FabricFlowLook): CSSProperties => {
  const [first, second = first, third = second] = fabricFlowColors(look);
  const ink = (color: string | undefined, share: number) =>
    `color-mix(in oklab, ${color} ${Math.min(100, Math.round(share * look.strength))}%, transparent)`;
  const step = 22 / look.scale;
  const folds = [first, second, third, second].flatMap((color, index) => [
    `${ink(color, 85)} ${index * step}%`,
    `${ink(color, 45)} ${(index + 0.5) * step}%`,
  ]);
  return {
    backgroundImage: `repeating-linear-gradient(${90 + look.angle}deg, ${folds.join(", ")}, ${ink(first, 85)} ${4 * step}%)`,
  };
};
