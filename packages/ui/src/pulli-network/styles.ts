import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const pulliNetworkStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
  },
});

export interface PulliNetworkProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "courtyard-thread"
   */
  preset?: "courtyard-thread" | "jasmine-string" | "fishing-net" | "lamp-festival";
  /** How many dots there are. A touch screen gets half. */
  count?: number;
  /** How near two dots must be to join, in px. */
  reach?: number;
  /** How far the strokes bow: 0 joins the dots with straight lines. */
  curve?: number;
  /** How large a dot is, in px. */
  dotSize?: number;
  /** How thick a stroke is where two dots are closest, in px. */
  lineWidth?: number;
  /** Whether the dots gather toward the pointer. */
  pointer?: "gather" | "none";
  /** How fast the dots drift. 0 stops them. */
  speed?: number;
  /** The strokes: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The dots. */
  dotColor?: ColorToken | CssColor;
  /** How strong the drawing is. */
  strength?: number;

  /** How far the strokes are softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the strokes take to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type PulliNetworkLook = Required<
  Pick<
    PulliNetworkProps,
    | "count"
    | "reach"
    | "curve"
    | "dotSize"
    | "lineWidth"
    | "pointer"
    | "speed"
    | "color"
    | "dotColor"
    | "strength"
  >
>;
