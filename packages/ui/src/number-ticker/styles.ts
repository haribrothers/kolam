import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

export const numberTickerStyles = tv({
  slots: {
    // Tabular figures, so the digits don't shift sideways while they roll.
    root: "inline-block tabular-nums",
    announced: "sr-only",
  },
});

export interface NumberTickerProps extends Omit<ComponentProps<"span">, "children"> {
  /** The number to show. A new value rolls to it over --duration-tick. */
  value: number;
  /** The number shown first, which rolls to `value` once it is on screen. */
  from?: number;
  /** How the number is written, as `Intl.NumberFormat` takes it. Whole numbers by default. */
  format?: Intl.NumberFormatOptions;
  /** The locale the number is written in. The browser's by default. */
  locale?: string;
}

/** Writes a number the way the ticker shows it: rounded to the format's digits. */
export function formatNumber(
  value: number,
  locale?: string,
  format: Intl.NumberFormatOptions = { maximumFractionDigits: 0 },
): string {
  return new Intl.NumberFormat(locale, format).format(value);
}
