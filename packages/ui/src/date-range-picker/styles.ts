import { tv } from "tailwind-variants";
import { Temporal } from "temporal-polyfill";
import {
  controlHeight,
  fieldFocus,
  fieldSurface,
  focusRing,
  invalidField,
  overlayRadius,
  overlaySurface,
  touchHitArea,
  touchTarget,
} from "../../system/control";
import { formatDate, parseDate } from "../calendar";

export const dateRangePickerStyles = tv({
  slots: {
    root: "flex w-full flex-col",
    field: "relative flex w-full items-center",
    input: [
      // A range takes its reading order from its own text, so "9 – 14 Nov 2026" stays in that
      // order right to left.
      "peer w-full min-w-0 ps-9 pe-3 text-foreground text-sm [unicode-bidi:plaintext]",
      fieldSurface,
      "transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard",
      "placeholder:text-placeholder hover:border-input-hover",
      fieldFocus,
      invalidField,
      touchTarget,
    ],
    start: "absolute inset-y-0 start-0 flex items-center ps-1.5",
    button: [
      "relative inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-badge text-muted-foreground",
      touchHitArea,
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-hover hover:text-foreground",
      "[&_svg]:size-icon-md",
      focusRing,
    ],
    positioner: "z-(--z-modal) outline-none",
    // About 560 px and more: the presets and two months side by side.
    popup: [
      "relative z-(--z-modal) flex max-w-[calc(100vw-1rem)] flex-col gap-3 p-3 text-foreground text-sm outline-none",
      overlayRadius,
      overlaySurface,
      "transition-[opacity,translate] duration-(--duration-base) ease-enter",
      "starting:opacity-0 data-starting-style:opacity-0 data-ending-style:opacity-0",
      "motion-safe:data-[side=bottom]:starting:-translate-y-1 motion-safe:data-[side=bottom]:data-starting-style:-translate-y-1",
      "motion-safe:data-[side=top]:starting:translate-y-1 motion-safe:data-[side=top]:data-starting-style:translate-y-1",
    ],
    body: "flex flex-col gap-3 sm:flex-row",
    presets:
      "flex shrink-0 flex-row flex-wrap gap-0.5 sm:w-32 sm:flex-col sm:border-border sm:border-e sm:pe-3",
    preset: [
      "flex h-8 shrink-0 cursor-pointer items-center rounded-badge px-2 text-start text-foreground text-sm pointer-coarse:h-11",
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-hover aria-pressed:bg-hover aria-pressed:font-medium",
      focusRing,
    ],
    footer: "flex flex-wrap items-center justify-between gap-3 border-border border-t pt-3",
    summary: "text-muted-foreground text-sm tabular-nums [unicode-bidi:plaintext]",
    actions: "flex gap-2",
    error:
      "mt-1.5 flex items-center gap-1.5 text-danger-text text-xs [&_svg]:size-3.5 [&_svg]:shrink-0",
  },
  variants: {
    size: {
      sm: { input: controlHeight.sm, button: "size-6" },
      md: { input: controlHeight.md },
      lg: { input: `${controlHeight.lg} text-base` },
    },
  },
  defaultVariants: { size: "md" },
});

/** A chosen span of days, both ends included. */
export interface CompleteRange {
  from: Temporal.PlainDate;
  to: Temporal.PlainDate;
}

export interface DateRangePickerProps {
  /** The range, or null for none. With it the picker is controlled. */
  value?: { from: Temporal.PlainDate; to: Temporal.PlainDate } | null;
  /** The range at first, when the picker is not controlled. */
  defaultValue?: { from: Temporal.PlainDate; to: Temporal.PlainDate } | null;
  /** Called with the new range after Apply or typing, or null when the field is cleared. */
  onValueChange?: (range: { from: Temporal.PlainDate; to: Temporal.PlainDate } | null) => void;
  /** Quick picks next to the calendars, such as `rangePresets(today)`. */
  presets?: { label: string; range: [Temporal.PlainDate, Temporal.PlainDate] }[];
  /** The longest range allowed, in days. */
  maxDays?: number;
  /** The footer counts days ("6 days", both ends included) or nights ("5 nights"). */
  count?: "days" | "nights";
  /** Days that can't be picked. A range can't cross them. */
  disabled?: (date: Temporal.PlainDate) => boolean;
  /** sm 32 px, md follows the density (38 px by default), lg 44 px. */
  size?: "sm" | "md" | "lg";
  /** A BCP 47 locale for the format, names and week start. Defaults to the device's language. */
  locale?: string;
  /** 0 Sunday, 1 Monday, 6 Saturday. Defaults to the locale's first day of the week. */
  weekStartsOn?: 0 | 1 | 6;
  /** Today, for relative words and the calendar's ring. Defaults to the device's date. */
  today?: Temporal.PlainDate;
  placeholder?: string;
  /** Submits the range with a form, as an ISO interval ("2026-11-09/2026-11-14"). */
  name?: string;
  /** Marks the field invalid, besides the picker's own checks. */
  invalid?: boolean;
  id?: string;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  /** Opens the popover at first. */
  defaultOpen?: boolean;
  /** Where the popover renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  /** Data attributes go to the field. */
  [dataAttribute: `data-${string}`]: string | undefined;
}

/** The usual quick picks: the last 7 days, the last 30 days and this quarter. */
export function rangePresets(
  today: Temporal.PlainDate,
): { label: string; range: [Temporal.PlainDate, Temporal.PlainDate] }[] {
  const quarter = today.with({ month: Math.floor((today.month - 1) / 3) * 3 + 1, day: 1 });
  return [
    { label: "Last 7 days", range: [today.subtract({ days: 6 }), today] },
    { label: "Last 30 days", range: [today.subtract({ days: 29 }), today] },
    { label: "This quarter", range: [quarter, quarter.add({ months: 3 }).subtract({ days: 1 })] },
  ];
}

/** A range as the field shows it: "9 Nov – 14 Nov 2026" in en-GB. */
export function formatRange(range: CompleteRange, locale: string): string {
  const start =
    range.from.year === range.to.year
      ? formatDate(range.from, locale, { day: "numeric", month: "short" })
      : formatDate(range.from, locale);
  return `${start} – ${formatDate(range.to, locale)}`;
}

/** Days in a range, both ends included. */
export const rangeDays = (range: CompleteRange) =>
  range.from.until(range.to, { largestUnit: "days" }).days + 1;

/** "6 days", or "5 nights" for the same range. */
export function countRange(range: CompleteRange, count: "days" | "nights" = "days"): string {
  const n = count === "nights" ? rangeDays(range) - 1 : rangeDays(range);
  return `${n} ${count === "nights" ? "night" : "day"}${n === 1 ? "" : "s"}`;
}

/**
 * Reads a typed range: two dates the date picker understands, joined by a dash or "to"
 * ("9 Nov – 14 Nov 2026", "09/11/2026 - 14/11/2026"). A start without a year takes the end's year.
 * Returns null for empty text, or an error that says what to fix.
 */
export function parseRange(
  text: string,
  { locale, today }: { locale: string; today: Temporal.PlainDate },
): { range: CompleteRange } | { error: string } | null {
  if (!text.trim()) return null;
  const ends = text.split(/\s*[–—]\s*|\s+-\s+|\s+to\s+/i);
  const example = formatRange({ from: today, to: today.add({ days: 5 }) }, locale);
  if (ends.length !== 2) return { error: `Enter a range like ${example}` };
  const end = parseDate(ends[1] as string, { locale, today });
  if (!end) return { error: `Enter a range like ${example}` };
  if ("error" in end) return end;
  const first = ends[0] as string;
  // "14 Nov" before "9 Dec 2026" is in 2026; relative words have no digits and keep today.
  const yearless = /\d/.test(first) && !/\d{4}/.test(first);
  const start = parseDate(first, {
    locale,
    today: yearless ? today.with({ year: end.date.year }) : today,
  });
  if (!start) return { error: `Enter a range like ${example}` };
  if ("error" in start) return start;
  if (Temporal.PlainDate.compare(end.date, start.date) < 0) {
    return { error: "End date is before the start" };
  }
  return { range: { from: start.date, to: end.date } };
}
