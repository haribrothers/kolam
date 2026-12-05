import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

/** A 1 px border-coloured line; with a label, two lines either side of quiet text. */
export const separatorStyles = tv({
  slots: {
    root: [
      "shrink-0 bg-border",
      "data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full",
      "data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch",
    ],
    labelled: "flex w-full items-center gap-3 text-muted-foreground text-xs",
    line: "h-px min-w-4 flex-1 bg-border",
    label: "shrink-0",
  },
});

export interface SeparatorProps extends Omit<ComponentProps<"div">, "children"> {
  orientation?: "horizontal" | "vertical";
  /**
   * Decorative by default, so assistive tech skips it. Set `false` when it divides menu groups
   * or toolbars, to give it `role="separator"`.
   */
  decorative?: boolean;
  /** Short text in the middle of a horizontal line, such as "or continue with". */
  label?: string;
}
