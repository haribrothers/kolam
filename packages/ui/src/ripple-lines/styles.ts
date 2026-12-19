import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const rippleLinesStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full",
  },
});

export interface RippleLinesProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "backwaters"
   */
  preset?: "backwaters" | "veena-strings" | "monsoon-wind" | "palm-fronds";
  /** Parallel lines that swell together, or loose ones that drift across each other. */
  mode?: "swell" | "float";
  /** Which way the lines run. */
  direction?: "horizontal" | "vertical";
  /** How many lines there are. */
  lines?: number;
  /** How thick a line is, in px. */
  lineWidth?: number;
  /** How high the waves rise. */
  height?: number;
  /** How fast the waves move. 0 stops them. */
  speed?: number;
  /** The first line's colour: a theme colour, or any CSS colour. */
  color?: "faint-foreground" | ColorToken | CssColor;
  /** The last line's colour, which the others run into. */
  color2?: "faint-foreground" | ColorToken | CssColor;
  /** How strong the lines are. */
  strength?: number;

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
export type RippleLinesLook = Required<
  Pick<
    RippleLinesProps,
    | "mode"
    | "direction"
    | "lines"
    | "lineWidth"
    | "height"
    | "speed"
    | "color"
    | "color2"
    | "strength"
  >
>;
