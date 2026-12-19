import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const emberFieldStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full",
    fallback: "absolute inset-0 [container-type:size]",
  },
});

/** `style` picks the look here, so the box takes its inline styles from a class instead. */
export interface EmberFieldProps extends Omit<ComponentProps<"div">, "style" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "hearth"
   */
  preset?: "hearth" | "ember-tide" | "havan-swirl" | "old-television" | "banked-coals";
  /** How the glow moves: in slow currents, in waves that roll up from the bottom, or round a centre. */
  style?: "currents" | "wave" | "swirl";
  /** How fine the pattern is: higher is finer. */
  scale?: number;
  /** How sharply the bright parts stand out from the dark. */
  contrast?: number;
  /** How many sparks rise from it. */
  sparks?: number;
  /** Adds the still scan lines of an old television. */
  finish?: "none" | "crt";
  /** The glow's main colour: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The second colour it runs into. */
  color2?: ColorToken | CssColor;
  /** The third colour. */
  color3?: ColorToken | CssColor;
  /** How strong the glow is. */
  strength?: number;
  /** How fast it moves. 0 stops it. */
  speed?: number;

  /** How far the glow is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the glow takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type EmberFieldLook = Required<
  Pick<
    EmberFieldProps,
    | "style"
    | "scale"
    | "contrast"
    | "sparks"
    | "finish"
    | "color"
    | "color2"
    | "color3"
    | "strength"
    | "speed"
  >
>;

/** The colours in use, as CSS values. */
export const emberFieldColors = ({ color, color2, color3 }: EmberFieldLook) =>
  [color, color2, color3].map(tokenColor);

/** The drawing held still as CSS gradients, for a browser without WebGL2. */
export const emberFieldStill = (look: EmberFieldLook): CSSProperties => {
  const [first, second = first, third = second] = emberFieldColors(look);
  const ink = (color: string | undefined, share: number) =>
    `color-mix(in oklab, ${color} ${Math.min(100, Math.round(share * look.strength))}%, transparent)`;
  const pool = (color: string | undefined, x: number, y: number, size: number, share: number) =>
    `radial-gradient(ellipse ${size}cqw ${size * 1.2}cqh at ${x}% ${y}%, ${ink(color, share)}, transparent)`;
  const lines =
    look.finish === "crt"
      ? [`repeating-linear-gradient(0deg, ${ink(first, 25)} 0 1px, transparent 1px 3px)`]
      : [];
  return {
    backgroundImage: [
      ...lines,
      pool(second, 25, 30, 34, 70),
      pool(third, 75, 70, 40, 65),
      pool(first, 60, 20, 46, 75),
      pool(first, 20, 85, 50, 80),
    ].join(", "),
  };
};
