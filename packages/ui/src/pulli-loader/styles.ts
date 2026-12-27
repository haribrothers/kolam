import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

/**
 * The wave: each dot's lit copy rises to full and swells a little as the wave passes, then fades
 * back to the faint dot under it. Only opacity and scale change, so it runs on the compositor.
 */
export const pulliLoaderKeyframes =
  "@keyframes pulli-loader-wave{0%,62%,100%{opacity:0;transform:scale(.8)}24%{opacity:1;transform:scale(1.18)}}";

export const pulliLoaderStyles = tv({
  slots: {
    root: "group/pulli-loader relative inline-grid shrink-0 place-items-center align-middle",
    dot: "relative block rounded-full bg-(--k-rest)",
    lit: [
      "absolute inset-0 rounded-full bg-(--k-line) opacity-0",
      // One wave per --duration-loop; each dot starts its share of the loop later than the last.
      "animate-[pulli-loader-wave_var(--duration-loop)_var(--ease-in-out)_infinite] [animation-delay:calc(var(--duration-loop)*var(--k-at)*-1)]",
      // With reduced motion it keeps running, three times slower, so "working" still shows.
      "group-data-slow/pulli-loader:[animation-duration:calc(var(--duration-loop)*3)] group-data-slow/pulli-loader:[animation-delay:calc(var(--duration-loop)*var(--k-at)*-3)]",
      "group-data-paused/pulli-loader:[animation-play-state:paused]",
    ],
  },
});

export interface PulliLoaderProps extends Omit<ComponentProps<"span">, "children" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "doorstep"
   */
  preset?: "doorstep" | "threshold-grid" | "long-row";
  /**
   * A row of dots, or a square grid of them that the wave crosses corner to corner.
   * @default "row"
   */
  layout?: "row" | "grid";
  /**
   * How many dots: along the row, or along each side of the grid. 3 to 9.
   * @default 5
   */
  dots?: number;
  /**
   * 40, 24 or 64 px: the row's width and the grid's side.
   * @default 40
   */
  size?: 40 | 24 | 64;
  /**
   * The colour the dots brighten to: a theme colour, or any CSS colour.
   * @default "accent"
   */
  color?: ColorToken | CssColor;
  /**
   * What is loading, for screen readers ("Loading themes").
   * @default "Loading"
   */
  label?: string;
  /** Milliseconds before it appears, so quick work never shows it. Default 300. */
  delay?: number;
}

/** How long a pulli loader waits before it appears. */
export const PULLI_LOADER_DELAY = 300;
