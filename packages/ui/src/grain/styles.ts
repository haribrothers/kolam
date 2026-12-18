import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const grainStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    svg: "absolute inset-0 size-full",
  },
});

/** The grain's opacity, 0.02 to 0.2, from a percentage. */
export const grainShare = (opacity: number): number => Math.min(20, Math.max(2, opacity)) / 100;

/** How much the noise is stretched into specks and gaps: its value times this, less the second. */
export const grainContrast = [3.2, 1.1] as const;

export interface GrainProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "film"
   */
  preset?: "film" | "sandstone" | "chalk-board";
  /** How strong the grain is, in percent: 2 to 20. */
  opacity?: number;
  /** How large each speck is, in px: 1 to 3. */
  size?: number;
  /** The specks' colour: a theme colour, or any CSS colour. */
  color?: "muted-foreground" | ColorToken | CssColor;
  /** How far the grain is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the grain takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}
