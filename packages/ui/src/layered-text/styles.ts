import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";
import { focusRing } from "../../system/control";

export const layeredTextStyles = tv({
  slots: {
    root: `relative inline-block whitespace-nowrap rounded-badge ${focusRing}`,
    // Everything in it only slides, and never turns, so every edge stays as sharp as plain text.
    stack: "relative inline-block",
    word: "relative",
    // A copy of the word, drawn from an attribute so it is never read, selected or copied. It is drawn
    // again half a step nearer, so the sides have no stairs at large sizes.
    layer:
      "pointer-events-none absolute inset-0 select-none before:content-[attr(data-text)] forced-colors:hidden after:absolute after:inset-0 after:[transform:translate(calc(var(--k-x)*var(--k-step)*-.5em),calc(var(--k-y)*var(--k-step)*-.5em))] after:content-[attr(data-text)]",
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
   * @default 20
   */
  gap?: number;
  /**
   * The layers' colour: a theme colour token, or any CSS colour.
   * @default "muted-foreground"
   */
  color?: "muted-foreground" | ColorToken | CssColor;
}
