import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const ikatBandsStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
  },
});

export interface IkatBandsProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "pochampally"
   */
  preset?: "pochampally" | "patola-silk" | "indigo-warp" | "river-cloth";
  /** Which way the bands run. */
  direction?: "horizontal" | "vertical";
  /** How deep a band is, in px. */
  size?: number;
  /** How far the dye has bled at the edges. */
  feather?: number;
  /** The dyes' main colour: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The second colour it runs into. */
  color2?: ColorToken | CssColor;
  /** The third colour. */
  color3?: ColorToken | CssColor;
  /** How strong the dyes are. */
  strength?: number;
  /** How fast the bands shift. 0 stops them. */
  speed?: number;

  /** How far the bands are softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the bands take to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type IkatBandsLook = Required<
  Pick<
    IkatBandsProps,
    "direction" | "size" | "feather" | "color" | "color2" | "color3" | "strength" | "speed"
  >
>;
