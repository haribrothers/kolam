import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const sikkuWeaveStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
  },
});

export interface SikkuWeaveProps extends ComponentProps<"div"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "doorstep"
   */
  preset?: "doorstep" | "rice-flour" | "lamp-trail" | "festival" | "quiet-grid" | "temple-floor";
  /** How many dots fit across, at least: 3 to 32. */
  columns?: number;
  /** How many dots fit down, at least: 3 to 20. */
  rows?: number;
  /** Dots in straight rows, or in staggered ones. */
  grid?: "square" | "diamond";
  /** How the design repeats itself. */
  symmetry?: "mirror" | "four-way" | "rotational" | "none";
  /** How many closed lines the design has: 1 to 6. */
  loops?: number;
  /** How the line turns round a dot: 0 round, 1 pointed like a petal. */
  curve?: number;
  /** Picks the design. The same seed always draws the same one. */
  seed?: number;
  /** The line's colour: a theme colour, or any CSS colour. */
  lineColor?: ColorToken | CssColor;
  /** The colour the line shades into, and the trail's. */
  lineColor2?: ColorToken | CssColor;
  /** How thick the line is, in px. */
  lineWidth?: number;
  /** How strong the drawing is. */
  strength?: number;
  /** Gives each loop one colour instead of shading along it. */
  loopColors?: boolean;
  /** Shows the dots the line passes round. */
  dots?: boolean;
  /** The dots' colour. */
  dotColor?: ColorToken | CssColor;
  /** How wide a dot is, in px. */
  dotSize?: number;
  /** Draws one design after another, runs a bright tail along the line, or reweaves a few crossings at a time. */
  mode?: "draw" | "trace" | "weave";
  /** How fast it moves. */
  speed?: number;
  /** How long the bright tail is, in dot steps. */
  tail?: number;
  /** How long a design rests before it changes, in seconds. */
  hold?: number;
  /** The drawing slowly brightens and dims. */
  breathing?: boolean;
  /** The dots near the pointer grow and brighten. */
  pointerGlow?: boolean;
  /** How far the glow reaches, in dot steps. */
  pointerRadius?: number;
  /** A click draws a new design from where it lands. */
  clickRedraw?: boolean;
  /** The first design draws itself when the background first shows. */
  drawIn?: boolean;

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
export type SikkuWeaveLook = Required<
  Pick<
    SikkuWeaveProps,
    | "columns"
    | "rows"
    | "grid"
    | "symmetry"
    | "loops"
    | "curve"
    | "seed"
    | "lineColor"
    | "lineColor2"
    | "lineWidth"
    | "strength"
    | "loopColors"
    | "dots"
    | "dotColor"
    | "dotSize"
    | "mode"
    | "speed"
    | "tail"
    | "hold"
    | "breathing"
    | "pointerGlow"
    | "pointerRadius"
    | "clickRedraw"
    | "drawIn"
  >
>;
