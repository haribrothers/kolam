import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

/** A point the scan finds, as percentages of the box from its top left corner. */
export interface ScanPoint {
  x: number;
  y: number;
}

export const scanSweepStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full",
  },
});

/** `style` picks the look here, so the box takes its inline styles from a class instead. */
export interface ScanSweepProps extends Omit<ComponentProps<"div">, "style" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "lighthouse"
   */
  preset?: "lighthouse" | "shore-watch" | "sonar-blue" | "bell-tower";
  /** An arm that turns round a centre, or a straight beam that crosses the box. */
  style?: "round" | "beam";
  /** How many rings the dial has, or how many lines the beam crosses. */
  rings?: number;
  /** How much of a turn the light behind the arm lasts. */
  trail?: number;
  /** The dial's size against the box's shorter side. Over 1 it runs past the edges. */
  size?: number;
  /** How large a point is, in px. */
  pointSize?: number;
  /** The arm and the dial: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The points and their pings. */
  pointColor?: ColorToken | CssColor;
  /** How strong the drawing is. */
  strength?: number;
  /** How fast it sweeps: 1 is once every 4 s. 0 stops it. */
  speed?: number;
  /** What it finds: each point's place as percentages of the box, from its top left corner. Left out, nine sample points show. */
  points?: readonly ScanPoint[];
  /** How far the scan is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the scan takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type ScanSweepLook = Required<
  Pick<
    ScanSweepProps,
    | "style"
    | "rings"
    | "trail"
    | "size"
    | "pointSize"
    | "color"
    | "pointColor"
    | "strength"
    | "speed"
    | "points"
  >
>;

/** The points it finds when it is given none. */
export const samplePoints: readonly ScanPoint[] = [
  { x: 14, y: 30 },
  { x: 22, y: 72 },
  { x: 31, y: 16 },
  { x: 38, y: 84 },
  { x: 60, y: 12 },
  { x: 67, y: 78 },
  { x: 74, y: 34 },
  { x: 83, y: 64 },
  { x: 90, y: 22 },
];
