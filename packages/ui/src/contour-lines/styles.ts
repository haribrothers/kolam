import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const contourLinesStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full",
    fallback: "absolute inset-0 size-full",
  },
});

export interface ContourLinesProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "nilgiri-map"
   */
  preset?: "nilgiri-map" | "tea-slopes" | "deccan-dusk" | "river-bed";
  /** How many heights have a line. */
  lines?: number;
  /** About how far apart the hills are, in px. */
  scale?: number;
  /** How thick a line is, in px. Every fifth is thicker, as on a map. */
  lineWidth?: number;
  /** The lines on low ground: a theme colour, or any CSS colour. */
  color?: "faint-foreground" | ColorToken | CssColor;
  /** The lines on high ground, which the others run into. */
  color2?: "faint-foreground" | ColorToken | CssColor;
  /** How strong the lines are. */
  strength?: number;
  /** How fast the land changes. 0 stops it once the lines are drawn. */
  speed?: number;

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
export type ContourLinesLook = Required<
  Pick<
    ContourLinesProps,
    "lines" | "scale" | "lineWidth" | "color" | "color2" | "strength" | "speed"
  >
>;

/** The colours in use, as CSS values. */
export const contourLinesColors = ({ color, color2 }: ContourLinesLook) =>
  [color, color2].map(tokenColor);

/** Lines one inside another round a single hill, on a box 100 × 60, for the still SVG. */
export const contourPaths = (lines: number): string[] =>
  Array.from({ length: lines }, (_, line) => {
    const size = 3 + (line / lines) * 78;
    const points = Array.from({ length: 48 }, (_, step) => {
      const angle = (step / 48) * Math.PI * 2;
      const bend =
        1 +
        0.16 * Math.sin(angle * 2 + 0.6) +
        0.1 * Math.sin(angle * 3 + 2 + line * 0.04) +
        0.05 * Math.sin(angle * 5 + 1);
      return `${(62 + Math.cos(angle) * size * bend).toFixed(1)} ${(26 + Math.sin(angle) * size * bend * 0.72).toFixed(1)}`;
    });
    return `M${points.join("L")}Z`;
  });
