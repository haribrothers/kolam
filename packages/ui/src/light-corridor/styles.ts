import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const lightCorridorStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full",
    fallback: "absolute inset-0 [container-type:size]",
  },
});

/** `style` picks the look here, so the box takes its inline styles from a class instead. */
export interface LightCorridorProps extends Omit<ComponentProps<"div">, "style" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "pillared-hall"
   */
  preset?: "pillared-hall" | "conch" | "temple-well" | "night-highway" | "indigo-gallery";
  /** Square rings, a winding stair of light, light that falls down a well, or a road at night. */
  style?: "corridor" | "spiral" | "fall" | "road";
  /** How close the rings or streaks are: higher is closer. */
  density?: number;
  /** How thick the light is. */
  thickness?: number;
  /** How far the light spills. */
  glow?: number;
  /** How far the corridor's end leans toward the pointer. 0 holds it in the middle. */
  lean?: number;
  /** The light's main colour: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The second colour it runs into. */
  color2?: ColorToken | CssColor;
  /** The third colour. */
  color3?: ColorToken | CssColor;
  /** How strong the light is. */
  strength?: number;
  /** How fast it comes toward you. 0 stops it. */
  speed?: number;

  /** How far the light is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the light takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type LightCorridorLook = Required<
  Pick<
    LightCorridorProps,
    | "style"
    | "density"
    | "thickness"
    | "glow"
    | "lean"
    | "color"
    | "color2"
    | "color3"
    | "strength"
    | "speed"
  >
>;

/** The colours in use, as CSS values. */
export const lightCorridorColors = ({ color, color2, color3 }: LightCorridorLook) =>
  [color, color2, color3].map(tokenColor);

/** The drawing held still as CSS gradients, for a browser without WebGL2. */
export const lightCorridorStill = (look: LightCorridorLook): CSSProperties => {
  const [first, second = first, third = second] = lightCorridorColors(look);
  const ink = (color: string | undefined, share: number) =>
    `color-mix(in oklab, ${color} ${Math.min(100, Math.round(share * look.strength))}%, transparent)`;
  if (look.style === "road")
    return {
      backgroundImage: [
        `linear-gradient(${ink(second, 60)}, transparent 30cqh)`,
        `conic-gradient(from 90deg at 50% 0, transparent 30deg, ${ink(first, 70)} 32deg, transparent 36deg 88deg, ${ink(second, 70)} 90deg, transparent 92deg 144deg, ${ink(first, 70)} 148deg, transparent 150deg)`,
      ].join(", "),
      backgroundPosition: "0 45cqh",
      backgroundRepeat: "no-repeat",
    };
  if (look.style !== "corridor") {
    const turns = look.style === "spiral" ? 6 : 24;
    const step = 360 / turns;
    return {
      backgroundImage: `repeating-conic-gradient(${ink(first, 60)} 0deg, ${ink(third, 25)} ${step * 0.4}deg, transparent ${step * 0.5}deg ${step}deg)`,
    };
  }
  // Frames inside frames, each smaller than the last.
  const frame = (index: number) => 100 * 0.68 ** index;
  const all = [first, second, third];
  return {
    backgroundImage: Array.from(
      { length: 6 },
      (_, index) => `linear-gradient(${ink(all[index % 3], 22)}, ${ink(all[(index + 1) % 3], 22)})`,
    ).join(", "),
    backgroundPosition: "center",
    backgroundRepeat: "no-repeat",
    backgroundSize: Array.from(
      { length: 6 },
      (_, index) => `${frame(index)}% ${frame(index)}%`,
    ).join(", "),
  };
};
