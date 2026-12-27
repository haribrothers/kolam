import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";

export const textRingStyles = tv({
  slots: {
    root: "relative inline-grid shrink-0 place-items-center",
    full: "sr-only select-none",
    // The ring is as big as its text is long, in em, so it follows the font size.
    ring: "col-start-1 row-start-1 overflow-visible fill-current",
    middle: "absolute inset-0 m-auto flex size-fit items-center justify-center",
    pause: "absolute -right-2 -bottom-2 size-7 text-muted-foreground",
  },
});

/** How long one turn takes at each speed, as a share of --duration-ambient. */
export const textRingSpeeds: Record<NonNullable<TextRingProps["speed"]>, number> = {
  slow: 2,
  normal: 1,
  fast: 0.5,
};

export interface TextRingProps extends Omit<ComponentProps<"span">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "seal"
   */
  preset?: "seal" | "counter-seal" | "slow-wheel";
  /** The text around the ring. End it with a separator, so its end and start stand apart. */
  text: string;
  /**
   * Which way it turns.
   * @default "clockwise"
   */
  direction?: "clockwise" | "anticlockwise";
  /**
   * How fast it turns: at normal speed one turn takes --duration-ambient.
   * @default "normal"
   */
  speed?: "slow" | "normal" | "fast";
  /** What stands in the middle, such as a logo or an icon. It doesn't turn. */
  children?: ReactNode;
}
