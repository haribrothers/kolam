import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const jaliLightStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
  },
});

export interface JaliLightProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "palace-window"
   */
  preset?: "palace-window" | "honeycomb-hall" | "garden-trellis" | "noon-court";
  /** The screen's carving: eight-pointed stars, a honeycomb, or a diagonal lattice. */
  pattern?: "star" | "hexagon" | "lattice";
  /** How wide one opening is, in px. */
  size?: number;
  /** How soft the edges of the light are, as if the screen stood further off. */
  softness?: number;
  /** How low the sun is: the light stretches and leans further. */
  slant?: number;
  /** The light: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The shade on the wall round it. */
  shadeColor?: ColorToken | CssColor;
  /** How strong the drawing is. */
  strength?: number;
  /** How fast the sun moves. 0 stops it. */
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
export type JaliLightLook = Required<
  Pick<
    JaliLightProps,
    "pattern" | "size" | "softness" | "slant" | "color" | "shadeColor" | "strength" | "speed"
  >
>;
