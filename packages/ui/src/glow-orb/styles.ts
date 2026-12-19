import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const glowOrbStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full",
    fallback: "absolute inset-0 [container-type:size]",
  },
});

/** `style` picks the look here, so the box takes its inline styles from a class instead. */
export interface GlowOrbProps extends Omit<ComponentProps<"div">, "style" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "oil-lamp"
   */
  preset?: "oil-lamp" | "glass-bangle" | "bronze-bell" | "full-moon" | "sea-glass";
  /** A soft glow, a ball of glass, or thin rings of light. */
  style?: "soft" | "glass" | "rings";
  /** What it is doing: a slow breath, a gentle pulse, a turning swirl, or a ripple that follows `level`. */
  state?: "idle" | "listening" | "thinking" | "speaking";
  /** How loud the voice is while it speaks, 0 to 1. */
  level?: number;
  /** How much of the box's shorter side it fills. */
  size?: number;
  /** The orb's main colour: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The second colour it runs into. */
  color2?: ColorToken | CssColor;
  /** The third colour. */
  color3?: ColorToken | CssColor;
  /** How strong the orb is. */
  strength?: number;
  /** How fast it moves. 0 stops it. */
  speed?: number;

  /** How far the orb is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the orb takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type GlowOrbLook = Required<
  Pick<
    GlowOrbProps,
    "style" | "state" | "level" | "size" | "color" | "color2" | "color3" | "strength" | "speed"
  >
>;

/** The colours in use, as CSS values. */
export const glowOrbColors = ({ color, color2, color3 }: GlowOrbLook) =>
  [color, color2, color3].map(tokenColor);

/** The drawing held still as CSS gradients, for a browser without WebGL2. */
export const glowOrbStill = (look: GlowOrbLook): CSSProperties => {
  const [first, second = first, third = second] = glowOrbColors(look);
  const ink = (color: string | undefined, share: number) =>
    `color-mix(in oklab, ${color} ${Math.min(100, Math.round(share * look.strength))}%, transparent)`;
  const size = look.size * 36;
  // Each state keeps a shape of its own: plain, ringed, half lit, or wide.
  const shape =
    look.state === "speaking"
      ? `ellipse ${size * 1.2}cqmin ${size * 0.85}cqmin`
      : `circle ${size}cqmin`;
  const ring = `radial-gradient(circle ${size * 1.35}cqmin, transparent 96%, ${ink(first, 70)} 97% 99%, transparent)`;
  const body =
    look.style === "rings"
      ? `radial-gradient(${shape}, transparent 60%, ${ink(second, 80)} 62% 64%, transparent 66% 78%, ${ink(third, 80)} 80% 82%, transparent 84% 96%, ${ink(first, 90)} 97% 99%, transparent)`
      : `radial-gradient(${shape}, ${ink(second, 95)}, ${ink(first, 90)} 55%, ${ink(third, look.style === "glass" ? 80 : 35)} ${look.style === "glass" ? 98 : 80}%, transparent)`;
  return {
    backgroundImage: [...(look.state === "listening" ? [ring] : []), body].join(", "),
    ...(look.state === "thinking"
      ? { maskImage: "conic-gradient(black, transparent 70%, black)" }
      : {}),
  };
};
