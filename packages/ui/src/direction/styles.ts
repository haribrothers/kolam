import type { ComponentProps } from "react";

/**
 * Sets the reading direction for everything inside: the `dir` attribute mirrors spacing and
 * alignment through logical properties (ms, me, ps, pe, start, end), and the primitive's
 * direction provider makes arrow keys in sliders, tabs and menus follow the reading direction.
 * The wrapper adds no box of its own unless it is given classes.
 */
export const directionClass = "contents";

export interface DirectionProps extends ComponentProps<"div"> {
  /** `rtl` for Arabic, Hebrew, Persian and Urdu; `ltr` otherwise. */
  dir: "ltr" | "rtl";
}
