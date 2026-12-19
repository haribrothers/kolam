import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const interactiveGridStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full",
  },
});

export interface InteractiveGridProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "courtyard-stones"
   */
  preset?: "courtyard-stones" | "pulli-ripple" | "jasmine-turn" | "reed-field";
  /** What each cell is: a square, a dot, a dash, or a small kolam flower. */
  cell?: "square" | "dot" | "line" | "shape";
  /** How wide a cell is, in px. */
  size?: number;
  /** How thick the lines are, in px. */
  lineWidth?: number;
  /** Cells light up, send a ring outward, or turn a quarter. */
  effect?: "light" | "ripple" | "turn";
  /** How far from the pointer cells answer, in px. */
  reach?: number;
  /** Lets a light wander over the grid while no pointer is on it. */
  wander?: boolean;
  /** What a lit cell is filled with: a theme colour, or any CSS colour. */
  color?: "accent-subtle" | ColorToken | CssColor;
  /** The outline of a lit cell. */
  edgeColor?: ColorToken | CssColor;
  /** The cells at rest. */
  lineColor?: "faint-foreground" | "border" | ColorToken | CssColor;
  /** How strong the grid is. */
  strength?: number;

  /** How far the grid is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the grid takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type InteractiveGridLook = Required<
  Pick<
    InteractiveGridProps,
    | "cell"
    | "size"
    | "lineWidth"
    | "effect"
    | "reach"
    | "wander"
    | "color"
    | "edgeColor"
    | "lineColor"
    | "strength"
  >
>;
