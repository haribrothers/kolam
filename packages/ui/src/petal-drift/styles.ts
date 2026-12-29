import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const petalDriftStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
  },
});

export interface PetalDriftProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "wedding-morning"
   */
  preset?: "wedding-morning" | "marigold-garland" | "jasmine-evening" | "rose-water";
  /** Which flowers fall. */
  petals?: "both" | "marigold" | "jasmine";
  /** How many fall at once. A touch screen gets half. */
  count?: number;
  /** How large the nearest petals are, in px. */
  size?: number;
  /** How far they swing from side to side. */
  sway?: number;
  /** Which way they are blown: below 0 toward the start, above 0 toward the end. */
  wind?: number;
  /** How fast they fall. 0 stops them. */
  speed?: number;
  /** The marigold petals: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The base of a marigold petal, and every third one. */
  color2?: ColorToken | CssColor;
  /** The shade and outline of the pale jasmine flowers. */
  jasmineColor?: "faint-foreground" | ColorToken | CssColor;
  /** How strong the petals are. */
  strength?: number;

  /** How far the petals are softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the petals take to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type PetalDriftLook = Required<
  Pick<
    PetalDriftProps,
    | "petals"
    | "count"
    | "size"
    | "sway"
    | "wind"
    | "speed"
    | "color"
    | "color2"
    | "jasmineColor"
    | "strength"
  >
>;
