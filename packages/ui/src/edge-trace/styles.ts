import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";
import type { CardProps } from "../card";

/** How far past the card its sparks and glow may be drawn, in px. Nothing is laid out there. */
export const edgeTraceRoom = 28;

export const edgeTraceStyles = tv({
  slots: {
    layer: "pointer-events-none absolute z-2",
    canvas: "absolute inset-0 size-full select-none",
  },
});

export interface EdgeTraceProps extends Omit<CardProps, "style" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "thread-of-light"
   */
  preset?: "thread-of-light" | "gold-thread" | "monsoon-wire" | "festival-star";
  /**
   * What goes round the edge: a light with a long tail, a crackling line, or a small star that
   * leaves dust behind.
   * @default "beam"
   */
  style?: "beam" | "electric" | "star";
  /**
   * The light: a theme colour, or any CSS colour.
   * @default "accent"
   */
  color?: ColorToken | CssColor;
  /**
   * How thick the line is, in px.
   * @default 1.5
   */
  thickness?: number;
  /**
   * beam and star: how much of the edge the tail covers, 0 to 1.
   * @default 0.35
   */
  tail?: number;
  /**
   * electric: a few sparks leave the edge and fade.
   * @default true
   */
  sparks?: boolean;
  /**
   * How long one lap of the card takes, in seconds.
   * @default 6
   */
  lap?: number;
}

/** What the light looks like, with every prop filled in. */
export type EdgeTraceLook = Required<
  Pick<EdgeTraceProps, "style" | "color" | "thickness" | "tail" | "sparks" | "lap">
>;

/** Where the pointer is over the card, in px from its top left, kept outside React. */
export interface EdgePointer {
  x: number;
  y: number;
  inside: boolean;
}

export const edgeTraceDefaults: EdgeTraceLook = {
  style: "beam",
  color: "accent",
  thickness: 1.5,
  tail: 0.35,
  sparks: true,
  lap: 6,
};
