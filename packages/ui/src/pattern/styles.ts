import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const patternStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    svg: "absolute inset-0 size-full",
  },
  variants: {
    fade: {
      none: {},
      edges: { svg: "[mask-image:radial-gradient(closest-side,black_35%,transparent)]" },
    },
  },
  defaultVariants: { fade: "none" },
});

/** One tile of a pattern, measured in cells: `size` px to a cell. */
export interface PatternTile {
  width: number;
  height: number;
  /** Lines, as SVG path data. */
  lines?: string;
  /** The middles of its dots. */
  dots?: readonly (readonly [x: number, y: number])[];
}

/** Each kind's tile, which repeats across and down with no seam. */
export const patternTiles: Record<NonNullable<PatternProps["kind"]>, PatternTile> = {
  // Every second row is shifted by half, as pulli dots are laid for a kolam.
  pulli: {
    width: 1,
    height: 1,
    dots: [
      [0.25, 0.25],
      [0.75, 0.75],
    ],
  },
  dot: { width: 1, height: 1, dots: [[0.5, 0.5]] },
  grid: { width: 1, height: 1, lines: "M0 .5H1M.5 0V1" },
  // Loops around every dot that cross half way to the next one.
  kolam: {
    width: 1,
    height: 1,
    lines:
      "M.5 0C.8 .12 .88 .2 1 .5M1 .5C.88 .8 .8 .88 .5 1M.5 1C.2 .88 .12 .8 0 .5M0 .5C.12 .2 .2 .12 .5 0",
    dots: [[0.5, 0.5]],
  },
  hexagon: {
    width: 1,
    height: 3 ** 0.5,
    lines: "M.5 0L1 .2887V.866L.5 1.1547L0 .866V.2887ZM.5 1.1547V1.7321",
  },
};

/** How large a dot is, in line thicknesses. */
export const patternDot = 1.5;

export interface PatternProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "temple-floor"
   */
  preset?: "temple-floor" | "graph-paper" | "honeycomb" | "threshold";
  /** Staggered pulli dots, dots in rows, lines, the loops of a kolam, or hexagons. */
  kind?: "pulli" | "dot" | "grid" | "kolam" | "hexagon";
  /** How far apart the pattern repeats, in px: 12 to 80. */
  size?: number;
  /** How thick its lines are, in px: 0.5 to 4. Dots grow with them. */
  thickness?: number;
  /** Fades the pattern out towards the edges of the box. */
  fade?: "none" | "edges";
  /** The pattern's colour: a theme colour, or any CSS colour. */
  color?: "faint-foreground" | "muted-foreground" | "border" | ColorToken | CssColor;
  /** How far the pattern is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the pattern takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}
