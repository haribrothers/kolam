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

/**
 * The kolam curves as text can follow them: the KolamPattern component's own sikku, and its lotus and wave
 * redrawn with round petals and ends, where theirs come to a point no letter could turn on.
 */
export const textAlongPathLines = {
  sikku:
    "M22.44 9.56C25.66 10.73 28 12.88 28 16C28 26 4 26 4 16C4 9.12 15.35 6.97 22.44 9.56C25.03 16.65 22.88 28 16 28C6 28 6 4 16 4C19.12 4 21.27 6.34 22.44 9.56",
  lotus:
    "M12 12H20C25.4 12 29.4 10 29.4 6.6S27 2.6 24.6 2.6S20 6.6 20 12V20C20 25.4 22 29.4 25.4 29.4S29.4 27 29.4 24.6S25.4 20 20 20H12C6.6 20 2.6 22 2.6 25.4S5 29.4 7.4 29.4S12 25.4 12 20V12C12 6.6 10 2.6 6.6 2.6S2.6 5 2.6 7.4S6.6 12 12 12",
  wave: "M16 16C18.6 20.2 21 23.4 24.6 23.4S30.4 20 30.4 16S28.2 8.6 24.6 8.6S18.6 11.8 16 16S11 23.4 7.4 23.4S1.6 20 1.6 16S3.8 8.6 7.4 8.6S13.4 11.8 16 16",
} as const;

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
