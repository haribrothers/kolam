import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const glyphFieldStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full font-mono",
  },
});

/** `style` picks the look here, so the box takes its inline styles from a class instead. */
export interface GlyphFieldProps extends Omit<ComponentProps<"div">, "style" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "night-letters"
   */
  preset?: "night-letters" | "kolam-spelled" | "railway-board" | "palm-leaf" | "bazaar-neon";
  /** Slow and quiet, falling in columns, running through two colours, or glowing in patches. */
  style?: "calm" | "terminal" | "gradient" | "neon";
  /** `glitch` shifts bands of glyphs sideways now and then, never more than 3 times a second. */
  effect?: "none" | "glitch";
  /** How large a glyph is, in px. */
  size?: number;
  /** A short word the glyphs gather to spell, up to 12 characters. */
  text?: string;
  /** Where in the box the word is spelled. */
  textPlace?: "bottom" | "center" | "top";
  /** The word: a theme colour, or any CSS colour. */
  textColor?: ColorToken | CssColor;
  /** The quiet glyphs. */
  color?: "faint-foreground" | ColorToken | CssColor;
  /** The falling columns, the first end of the gradient, and the first glow. */
  color2?: ColorToken | CssColor;
  /** The other end of the gradient, and the second glow. */
  color3?: ColorToken | CssColor;
  /** How strong the field is. */
  strength?: number;
  /** How fast it changes. 0 stops it. */
  speed?: number;

  /** How far the field is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the field takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type GlyphFieldLook = Required<
  Pick<
    GlyphFieldProps,
    | "style"
    | "effect"
    | "size"
    | "text"
    | "textPlace"
    | "textColor"
    | "color"
    | "color2"
    | "color3"
    | "strength"
    | "speed"
  >
>;
