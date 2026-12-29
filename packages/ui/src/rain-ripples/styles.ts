import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const rainRipplesStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
  },
});

export interface RainRipplesProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "first-drops"
   */
  preset?: "first-drops" | "monsoon-noon" | "temple-tank" | "evening-shower";
  /** How many drops land a second. A touch screen gets half. */
  rate?: number;
  /** How wide the largest rings grow, in px. */
  spread?: number;
  /** How many rings a drop spreads. */
  rings?: number;
  /** How low you look across the water: 0 is straight down. */
  tilt?: number;
  /** How thick a ring is, in px. */
  lineWidth?: number;
  /** The rings: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The light a ring catches on its far side, and the falling drops. */
  lightColor?: ColorToken | CssColor;
  /** How strong the rings are. */
  strength?: number;
  /** How fast the rings spread. 0 stops the rain. */
  speed?: number;

  /** How far the rings are softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the rings take to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type RainRipplesLook = Required<
  Pick<
    RainRipplesProps,
    | "rate"
    | "spread"
    | "rings"
    | "tilt"
    | "lineWidth"
    | "color"
    | "lightColor"
    | "strength"
    | "speed"
  >
>;
