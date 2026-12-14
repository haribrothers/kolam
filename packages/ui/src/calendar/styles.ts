import { useSyncExternalStore } from "react";
import { tv } from "tailwind-variants";
import { Temporal } from "temporal-polyfill";
import { focusRing, touchHitArea } from "../../system/control";

export const calendarStyles = tv({
  slots: {
    root: "flex flex-col gap-4 text-foreground text-sm sm:flex-row",
    month: "flex flex-col gap-2",
    header: "flex h-8 items-center justify-between gap-1",
    nav: [
      "relative inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-badge text-muted-foreground",
      touchHitArea,
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-hover hover:text-foreground",
      // The chevron icons turn round themselves in right-to-left text.
      "[&_svg]:size-icon-sm",
      focusRing,
    ],
    spacer: "size-7 shrink-0",
    label: "font-semibold text-foreground text-sm",
    grid: "border-collapse",
    weekday: "size-8 p-0 text-center font-normal text-muted-foreground text-xs",
    cell: "p-0 text-center",
    // Day cells are 32 px, 44 px on touch screens.
    day: [
      "relative inline-flex size-8 cursor-pointer select-none items-center justify-center rounded-control text-foreground text-sm tabular-nums pointer-coarse:size-11",
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-hover",
      // Today has a ring; selected days take the primary colour; the span of a range takes --range.
      "data-today:border data-today:border-input data-today:font-semibold",
      "data-in-range:rounded-none data-in-range:bg-range data-in-range:hover:bg-range",
      "data-selected:bg-primary data-selected:text-primary-foreground data-selected:hover:bg-primary-hover",
      // Disabled days are struck through and can't be picked.
      "aria-disabled:cursor-not-allowed aria-disabled:text-faint-foreground aria-disabled:line-through aria-disabled:hover:bg-transparent",
      focusRing,
    ],
    // Days from the month before are faint and only drawn: the number is generated content.
    outside:
      "inline-flex size-8 select-none items-center justify-center text-faint-foreground text-sm tabular-nums before:content-[attr(data-day)] pointer-coarse:size-11",
  },
});

/** A span of days. `to` is missing while only the start is picked. */
export interface DateRange {
  from: Temporal.PlainDate;
  to?: Temporal.PlainDate;
}

export interface CalendarProps {
  /** Pick one day, a range, or several days. */
  mode?: "single" | "range" | "multiple";
  /** The picked day (single) or range (range). */
  selected?: Temporal.PlainDate | { from: Temporal.PlainDate; to?: Temporal.PlainDate };
  /** The picked days in `multiple` mode. */
  selectedDates?: Temporal.PlainDate[];
  /**
   * Called with the new selection: a PlainDate, a DateRange or a PlainDate[] by mode. With it the
   * calendar is controlled; without it the calendar keeps its own selection.
   */
  onSelect?: (value: unknown) => void;
  /** Days that can't be picked. They are struck through, and a range can't cross them. */
  disabled?: (date: Temporal.PlainDate) => boolean;
  /** One month, or two side by side. */
  months?: 1 | 2;
  /** 0 Sunday, 1 Monday, 6 Saturday. Defaults to the locale's first day of the week. */
  weekStartsOn?: 0 | 1 | 6;
  /** The first month shown. Defaults to the month of the selection, or of today. */
  defaultMonth?: Temporal.PlainDate;
  /** Today. Defaults to the device's date. */
  today?: Temporal.PlainDate;
  /** A BCP 47 locale for names and week start. Defaults to the device's language. */
  locale?: string;
  /** Moves focus to the active day when the calendar mounts. */
  autoFocus?: boolean;
  /** Called when a range end is refused because a disabled day lies between the two ends. */
  onRangeRefused?: (end: Temporal.PlainDate) => void;
  className?: string;
  "aria-label"?: string;
}

const noSubscribe = () => () => {};

/** The person's locale on the device: `en-US` while rendering on the server. */
export function useLocale(locale?: string): string {
  const device = useSyncExternalStore(
    noSubscribe,
    () => navigator.language || "en-US",
    () => "en-US",
  );
  return locale ?? device;
}

/** Today on the device, or `today` when given. Undefined while rendering on the server. */
export function useToday(today?: Temporal.PlainDate): Temporal.PlainDate | undefined {
  const iso = useSyncExternalStore(
    noSubscribe,
    () => Temporal.Now.plainDateISO().toString(),
    () => "",
  );
  return today ?? (iso ? Temporal.PlainDate.from(iso) : undefined);
}

/** A PlainDate from an ISO string such as "2026-11-18", or null when it isn't one. */
export function dateFromString(value: string | null | undefined): Temporal.PlainDate | null {
  try {
    return value ? Temporal.PlainDate.from(value, { overflow: "reject" }) : null;
  } catch {
    return null;
  }
}

/** The ISO string of a date, such as "2026-11-18", or "" for none. */
export function dateToString(date: Temporal.PlainDate | null | undefined): string {
  return date ? date.toString() : "";
}

const utc = (date: Temporal.PlainDate) => {
  const out = new Date(0);
  out.setUTCFullYear(date.year, date.month - 1, date.day);
  return out;
};

const formatter = (locale: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });

/** Thin and narrow spaces read as plain spaces. */
const plainSpaces = (text: string) => text.replace(/[  ]/g, " ");

/** A date in the locale's medium form: "18 Nov 2026" in en-GB, "Nov 18, 2026" in en-US. */
export function formatDate(
  date: Temporal.PlainDate,
  locale: string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" },
): string {
  return plainSpaces(formatter(locale, options).format(utc(date)));
}

/** Two dates as the locale writes a span: "9 – 14 Nov" in en-GB. */
export function formatDateSpan(
  from: Temporal.PlainDate,
  to: Temporal.PlainDate,
  locale: string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" },
): string {
  return plainSpaces(formatter(locale, options).formatRange(utc(from), utc(to)));
}

const parts = (locale: string) =>
  formatter(locale, { day: "2-digit", month: "2-digit", year: "numeric" }).formatToParts(
    utc(Temporal.PlainDate.from("2026-11-18")),
  );

/** The numeric format the locale expects, as a hint: "DD/MM/YYYY" in en-GB. */
export function dateFormatHint(locale: string): string {
  const names: Record<string, string> = { day: "DD", month: "MM", year: "YYYY" };
  return parts(locale)
    .map((part) => names[part.type] ?? part.value.replace(/[‎‏]/g, ""))
    .join("");
}

// Regions whose weeks start on Sunday or Saturday; the rest start on Monday.
const sundayRegions =
  "AG AS BD BR BS BT BW BZ CA CN CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW";
const saturdayRegions = "AE AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY";

/** The first day of the week in a locale: 0 Sunday, 1 Monday, 6 Saturday. */
export function weekStartFor(locale: string): 0 | 1 | 6 {
  try {
    const info = new Intl.Locale(locale) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    const first = info.getWeekInfo?.().firstDay ?? info.weekInfo?.firstDay;
    if (first !== undefined) return first === 7 ? 0 : first === 6 ? 6 : 1;
    const region = info.maximize().region ?? "";
    if (sundayRegions.includes(region)) return 0;
    return saturdayRegions.includes(region) ? 6 : 1;
  } catch {
    return 1;
  }
}

/** Days from the start of the week (`weekStartsOn`) to `date`, 0 to 6. */
export const weekOffset = (date: Temporal.PlainDate, weekStartsOn: number) =>
  (date.dayOfWeek - weekStartsOn + 7) % 7;

export type DateParse = { date: Temporal.PlainDate } | { error: string };

const englishMonths = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

/** Lower-case month names in the locale and in English, long and short, without dots. */
function monthNames(locale: string): string[][] {
  const long = formatter(locale, { month: "long" });
  const short = formatter(locale, { month: "short" });
  return englishMonths.map((english, index) => {
    const date = Temporal.PlainDate.from({ year: 2026, month: index + 1, day: 1 });
    return [long.format(utc(date)), short.format(utc(date)), english]
      .map((name) => name.toLowerCase().replace(/\./g, ""))
      .filter(Boolean);
  });
}

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/**
 * Reads a typed date: the locale's numeric order ("18/11/2026" in en-GB), ISO ("2026-11-18"), a
 * month name ("18 Nov 2026", "November 18"), or a relative day ("today", "tomorrow", "yesterday",
 * also in the locale's words). A missing year is this year. Returns null for empty text, or an
 * error that says what to fix.
 */
export function parseDate(
  text: string,
  { locale, today }: { locale: string; today: Temporal.PlainDate },
): DateParse | null {
  const input = text
    .trim()
    .toLowerCase()
    .replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 0xf));
  if (!input) return null;
  const words = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  for (const [offset, english] of [
    [-1, "yesterday"],
    [0, "today"],
    [1, "tomorrow"],
  ] as const) {
    if (input === english || input === words.format(offset, "day").toLowerCase()) {
      return { date: today.add({ days: offset }) };
    }
  }
  const numbers = input.match(/\d+/g) ?? [];
  const letters = input.replace(/[\d\s.,/-]+/g, " ").trim();
  let day: number | undefined;
  let month: number | undefined;
  let year: number | undefined;
  if (!letters && (numbers.length === 3 || numbers.length === 2)) {
    let order: string[] = parts(locale)
      .map((part) => part.type)
      .filter((type) => type === "day" || type === "month" || type === "year");
    if ((numbers[0] as string).length === 4) order = ["year", "month", "day"];
    if (numbers.length === 2) order = order.filter((type) => type !== "year");
    const digits = (type: string) => numbers[order.indexOf(type)] ?? "";
    day = Number(digits("day"));
    month = Number(digits("month"));
    // A two-digit year is in this century; no year at all is this year.
    const yearDigits = digits("year");
    year = !yearDigits ? today.year : Number(yearDigits) + (yearDigits.length === 2 ? 2000 : 0);
  } else if (letters && !letters.includes(" ") && numbers.length >= 1 && numbers.length <= 2) {
    const names = monthNames(locale);
    const found = names.findIndex((list) =>
      list.some((name) => name === letters || (letters.length >= 3 && name.startsWith(letters))),
    );
    if (found >= 0) {
      month = found + 1;
      const yearText = numbers.find((n) => n.length === 4);
      const rest = numbers.filter((n) => n !== yearText);
      day = Number(rest[0]);
      year = yearText ? Number(yearText) : rest[1] ? 2000 + Number(rest[1]) : today.year;
    }
  }
  if (day === undefined || month === undefined || year === undefined || Number.isNaN(day)) {
    return { error: `Enter a date like ${dateFormatHint(locale)}` };
  }
  if (month < 1 || month > 12) return { error: "Months go from 1 to 12" };
  const days = Temporal.PlainYearMonth.from({ year, month }).daysInMonth;
  if (day < 1 || day > days) {
    const name = capital(englishMonths[month - 1] as string);
    return { error: `${name} has ${days} days in ${year}` };
  }
  return { date: Temporal.PlainDate.from({ year, month, day }) };
}

/** Whether any day from `a` to `b` (either order, both included) is disabled. */
export function crossesDisabled(
  a: Temporal.PlainDate,
  b: Temporal.PlainDate,
  disabled: ((date: Temporal.PlainDate) => boolean) | undefined,
): boolean {
  if (!disabled) return false;
  const [start, end] = Temporal.PlainDate.compare(a, b) <= 0 ? [a, b] : [b, a];
  for (let day = start; Temporal.PlainDate.compare(day, end) <= 0; day = day.add({ days: 1 })) {
    if (disabled(day)) return true;
  }
  return false;
}
