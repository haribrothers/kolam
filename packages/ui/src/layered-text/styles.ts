import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";
import { focusRing } from "../../system/control";

export const layeredTextStyles = tv({
  slots: {
    root: `relative inline-block whitespace-nowrap rounded-badge [perspective:var(--perspective-near)] ${focusRing}`,
    stack: "relative inline-block [transform-style:preserve-3d]",
    // Holds the word's place in the line.
    space: "invisible before:content-[attr(data-text)]",
    // A leaning word is a flat picture to the browser, and at its own size its edges go soft. It
    // is drawn at twice the size and shown at half, so it stays sharp.
    word: "absolute top-0 left-0 w-max origin-top-left supports-[zoom:2]:[transform:scale(.5)] supports-[zoom:2]:[zoom:2]",
    // A copy of the word, drawn from an attribute so it is never read, selected or copied.
    layer:
      "pointer-events-none absolute inset-0 select-none before:content-[attr(data-text)] forced-colors:hidden",
  },
});

export interface LayeredTextProps extends Omit<ComponentProps<"span">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "carved-block"
   */
  preset?: "carved-block" | "paper-stack" | "deep-relief";
  /** The word it stacks. */
  children: string;
  /**
   * How many layers stand behind the word.
   * @default 6
   */
  layers?: number;
  /**
   * How far apart the layers stand, in hundredths of the font size.
   * @default 6
   */
  gap?: number;
  /**
   * The layers' colour: a theme colour token, or any CSS colour.
   * @default "muted-foreground"
   */
  color?: "muted-foreground" | ColorToken | CssColor;
}
