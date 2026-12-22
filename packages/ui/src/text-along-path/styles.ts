import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";
import { focusRing } from "../../system/control";

export const textAlongPathStyles = tv({
  slots: {
    root: "relative flex w-full flex-col items-center gap-2",
    full: "sr-only select-none",
    // What the hand and the arrow keys move. Vertical swipes still scroll the page.
    track: `relative w-full rounded-card ${focusRing}`,
    art: "block h-auto w-full overflow-visible",
    band: "transition-[stroke] duration-base ease-standard",
    controls: "flex items-center gap-1 text-muted-foreground",
    button: "size-8",
  },
  variants: {
    drag: { true: { track: "cursor-grab touch-pan-y select-none data-dragging:cursor-grabbing" } },
  },
});

/** How far the text moves at each speed, in em a second. */
export const textAlongPathSpeeds: Record<NonNullable<TextAlongPathProps["speed"]>, number> = {
  slow: 0.7,
  normal: 1.6,
  fast: 3.4,
};

export interface TextAlongPathProps extends Omit<ComponentProps<"div">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "resting-thread"
   */
  preset?: "resting-thread" | "temple-ribbon" | "lotus-round" | "river";
  /** The text on the path. Longer than the path, it is cut with an ellipsis. */
  text: string;
  /**
   * The path: a kolam curve by name, or the `d` of an SVG path.
   * @default "sikku"
   */
  path?: "lotus" | "sikku" | "wave" | (string & Record<never, never>);
  /**
   * Moves the text along the path, round and round, with a button to pause it.
   * @default false
   */
  loop?: boolean;
  /**
   * How fast it moves along.
   * @default "normal"
   */
  speed?: "slow" | "normal" | "fast";
  /**
   * Sets copies of the text along the whole path. Screen readers still read it once.
   * @default false
   */
  repeat?: boolean;
  /**
   * A coloured band along the path behind the text.
   * @default false
   */
  band?: boolean;
  /**
   * The band's colour: a theme colour token, or any CSS colour.
   * @default "accent-subtle"
   */
  bandColor?: "accent-subtle" | ColorToken | CssColor;
  /**
   * Lets the text be dragged and thrown along the path.
   * @default false
   */
  draggable?: boolean;
}
