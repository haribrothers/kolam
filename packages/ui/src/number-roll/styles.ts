import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

export const numberRollStyles = tv({
  slots: {
    // Tabular figures, so the digits don't shift sideways while they roll.
    root: "inline-block tabular-nums",
    announced: "sr-only",
  },
});

export interface NumberRollProps extends Omit<ComponentProps<"span">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "ledger"
   */
  preset?: "ledger" | "headline";
  /** The number to show. A new value rolls to it over --duration-tick. */
  value: number;
  /** The number shown first, which rolls to `value` once it is on screen. */
  from?: number;
  /**
   * How the number is written: `"standard"` for whole numbers, `"compact"` for short forms such
   * as 1.3K, or any options `Intl.NumberFormat` takes.
   */
  format?: "standard" | "compact" | Intl.NumberFormatOptions;
  /** The locale the number is written in. The browser's by default. */
  locale?: string;
}

/** The named formats: whole numbers, and short forms such as 1.3K. */
export const numberFormats = {
  standard: { maximumFractionDigits: 0 },
  compact: { notation: "compact", maximumFractionDigits: 1 },
} as const satisfies Record<string, Intl.NumberFormatOptions>;

/** Writes a number the way the number roll shows it: rounded to the format's digits. */
export function formatNumber(
  value: number,
  locale?: string,
  format: NumberRollProps["format"] = "standard",
): string {
  const options = typeof format === "string" ? numberFormats[format] : format;
  return new Intl.NumberFormat(locale, options).format(value);
}
