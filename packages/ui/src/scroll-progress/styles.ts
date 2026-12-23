import type { ComponentProps, RefObject } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const scrollProgressStyles = tv({
  slots: {
    root: "pointer-events-none inset-x-0 z-(--z-sticky)",
    line: "absolute inset-0 overflow-hidden",
    // It slides in whole from the start of the text, so round ends stay round.
    fill: "size-full [--line-from:-100%] rtl:[--line-from:100%] [transform:translateX(var(--line-from))]",
    mark: "absolute top-1/2 aspect-square -translate-y-1/2 -translate-x-1/2 rounded-full rtl:translate-x-1/2",
    lit: "absolute inset-0 rounded-full opacity-0",
  },
  variants: {
    position: { top: { root: "top-0" }, bottom: { root: "bottom-0" } },
    ends: { square: {}, round: { line: "rounded-full", fill: "rounded-full" } },
    // Beside a box it stays on the box's edge; otherwise it stays on the window's.
    boxed: { true: { root: "absolute" }, false: { root: "fixed" } },
  },
});

export interface ScrollProgressProps extends Omit<ComponentProps<"div">, "children" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "reading-line"
   */
  preset?: "reading-line" | "pulli-path" | "temple-cord" | "thin-ink";
  /**
   * A box with its own scrolling to follow in place of the page. Put the line beside the box, in
   * an element with `position: relative`.
   */
  target?: RefObject<HTMLElement | null>;
  /**
   * The edge it runs along.
   * @default "top"
   */
  position?: "top" | "bottom";
  /**
   * How thick the line is, in px.
   * @default 3
   */
  thickness?: number;
  /**
   * The line's ends.
   * @default "square"
   */
  ends?: "square" | "round";
  /**
   * How many pulli dots stand along the line. Each lights up as the line reaches it.
   * @default 0
   */
  marks?: number;
  /**
   * The line's colour: a theme colour or any CSS colour.
   * @default "accent"
   */
  color?: ColorToken | CssColor;
  /**
   * Shows the way ahead as a quiet line under it.
   * @default false
   */
  track?: boolean;
}
