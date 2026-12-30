import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const athangudiTilesStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
  },
});

export interface AthangudiTilesProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "chettinad-hall"
   */
  preset?: "chettinad-hall" | "temple-star" | "verandah-border" | "kitchen-floor";
  /** Flowers in circles, eight-pointed stars, or a plain floor inside a patterned border. */
  pattern?: "rosette" | "star" | "border";
  /** About how wide a tile is, in px; whole tiles fill the box. */
  size?: number;
  /** The gap between tiles, in px. */
  grout?: number;
  /** The corner at the top the laying starts from. */
  corner?: "start" | "end";
  /** The tiles' main colour: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The second colour it runs into. */
  color2?: ColorToken | CssColor;
  /** The third colour. */
  color3?: ColorToken | CssColor;
  /** How strong the tiles are. */
  strength?: number;
  /** How fast they are laid. */
  speed?: number;
  /** Plays the laying once on a page in a session, then shows it finished. `false` plays it on every visit. */
  once?: boolean;
  /** How far the floor is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the floor takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type AthangudiTilesLook = Required<
  Pick<
    AthangudiTilesProps,
    | "pattern"
    | "size"
    | "grout"
    | "corner"
    | "color"
    | "color2"
    | "color3"
    | "strength"
    | "speed"
    | "once"
  >
>;
