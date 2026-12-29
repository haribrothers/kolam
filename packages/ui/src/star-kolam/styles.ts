import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const starKolamStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
  },
});

export interface StarKolamProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "clear-night"
   */
  preset?: "clear-night" | "saptarishi" | "new-moon" | "diwali-sky";
  /** How many stars there are. A touch screen gets half. */
  stars?: number;
  /** How large a star is, in px. */
  starSize?: number;
  /** How far the stars dim and brighten. */
  twinkle?: number;
  /** Seconds from one kolam to the next. */
  figureEvery?: number;
  /** How wide a kolam is, in px. */
  figureSize?: number;
  /** Picks the sky and its kolams. The same seed always gives the same ones. */
  seed?: number;
  /** The stars: a theme colour, or any CSS colour. */
  starColor?: ColorToken | CssColor;
  /** The line that joins them. */
  color?: ColorToken | CssColor;
  /** How strong the drawing is. */
  strength?: number;

  /** How far the stars are softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the stars take to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type StarKolamLook = Required<
  Pick<
    StarKolamProps,
    | "stars"
    | "starSize"
    | "twinkle"
    | "figureEvery"
    | "figureSize"
    | "seed"
    | "starColor"
    | "color"
    | "strength"
  >
>;
