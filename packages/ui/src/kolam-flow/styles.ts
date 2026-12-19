import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const kolamFlowStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full",
    fallback: "absolute inset-0 [container-type:size]",
  },
});

/** `style` picks the look here, so the box takes its inline styles from a class instead. */
export interface KolamFlowProps extends Omit<ComponentProps<"div">, "style" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "river-of-lines"
   */
  preset?: "river-of-lines" | "tied-knot" | "coir" | "jasmine-braid" | "moonlit-tide";
  /** The lines: a stream of them, a stream that gathers into knots, loose fibres, or strands that twist round each other. */
  style?: "lines" | "pinched" | "fibres" | "twists";
  /** How many lines there are: 6 to 60. Twists have a group of strands for every five. */
  count?: number;
  /** How thick a line is, in px. */
  lineWidth?: number;
  /** How far the lines swing. */
  bend?: number;
  /** Which way they run, in degrees. */
  angle?: number;
  /** The lines' main colour: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The second colour it runs into. */
  color2?: ColorToken | CssColor;
  /** The third colour. */
  color3?: ColorToken | CssColor;
  /** How much the lines glow. */
  glow?: number;
  /** How strong the lines are. */
  strength?: number;
  /** How fast they move. 0 stops them. */
  speed?: number;
  /** The lines bend towards the pointer. */
  followPointer?: boolean;

  /** How far the lines are softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the lines take to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type KolamFlowLook = Required<
  Pick<
    KolamFlowProps,
    | "style"
    | "count"
    | "lineWidth"
    | "bend"
    | "angle"
    | "color"
    | "color2"
    | "color3"
    | "glow"
    | "strength"
    | "speed"
    | "followPointer"
  >
>;

/** The colours in use, as CSS values. */
export const kolamFlowColors = ({ color, color2, color3 }: KolamFlowLook) =>
  [color, color2, color3].map(tokenColor);

/** The drawing held still as CSS gradients, for a browser without WebGL2. */
export const kolamFlowStill = (look: KolamFlowLook): CSSProperties => {
  const [first, second = first, third = second] = kolamFlowColors(look);
  const ink = (color: string | undefined, share: number) =>
    `color-mix(in oklab, ${color} ${Math.min(100, Math.round(share * look.strength))}%, transparent)`;
  const step = 600 / look.count;
  return {
    backgroundImage: [first, second, third]
      .map((color, index) => {
        const at = (index + 0.5) * step;
        return `repeating-linear-gradient(${look.angle + index * 4 - 4}deg, transparent 0, transparent ${at}px, ${ink(color, 80)} ${at + 0.5}px, ${ink(color, 80)} ${at + look.lineWidth}px, transparent ${at + look.lineWidth + 0.5}px, transparent ${3 * step}px)`;
      })
      .join(", "),
  };
};
