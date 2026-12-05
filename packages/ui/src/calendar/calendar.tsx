"use client";

import { type KeyboardEvent, useEffect, useId, useMemo, useRef, useState } from "react";
import { Temporal } from "temporal-polyfill";
import {
  type CalendarProps,
  calendarStyles,
  crossesDisabled,
  type DateRange,
  formatDate,
  useLocale,
  useToday,
  weekOffset,
  weekStartFor,
} from "./styles";

const styles = calendarStyles();
const { compare } = Temporal.PlainDate;
const same = (a: Temporal.PlainDate | undefined, b: Temporal.PlainDate | undefined) =>
  Boolean(a && b && a.equals(b));

function Chevron({ next }: { next?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={next ? "M9 6l6 6-6 6" : "M15 6l-6 6 6 6"} />
    </svg>
  );
}

const asRange = (value: CalendarProps["selected"]): DateRange | undefined =>
  value && "from" in value ? value : undefined;
const asDay = (value: CalendarProps["selected"]): Temporal.PlainDate | undefined =>
  value && !("from" in value) ? value : undefined;

/**
 * A month grid for picking a day, a range or several days. Arrows move by day and week, Page Up
 * and Page Down by month (with Shift, by year), Home and End to the ends of the week, and Enter
 * or Space picks. In range mode the first pick sets the start, the second the end, and Shift with
 * an arrow on an end moves that end.
 */
export function Calendar({
  mode = "single",
  selected,
  selectedDates,
  onSelect,
  disabled,
  months = 1,
  weekStartsOn,
  defaultMonth,
  today: todayProp,
  locale: localeProp,
  autoFocus = false,
  onRangeRefused,
  className,
  "aria-label": ariaLabel,
}: CalendarProps) {
  const locale = useLocale(localeProp);
  const today = useToday(todayProp);
  const weekStart = weekStartsOn ?? weekStartFor(locale);
  const [own, setOwn] = useState<{
    selected?: CalendarProps["selected"];
    dates?: typeof selectedDates;
  }>({ selected, dates: selectedDates });
  const current = onSelect ? { selected, dates: selectedDates } : own;
  const range = mode === "range" ? asRange(current.selected) : undefined;
  const day = mode === "single" ? asDay(current.selected) : undefined;
  const dates = mode === "multiple" ? (current.dates ?? []) : [];

  const start =
    defaultMonth ?? day ?? range?.from ?? dates[0] ?? today ?? Temporal.Now.plainDateISO();
  const [first, setFirst] = useState(() => start.toPlainYearMonth());
  // Focus starts on the picked day, else today, when the first months show it.
  const [focused, setFocused] = useState<Temporal.PlainDate>(() => {
    const preferred = day ?? range?.from ?? dates[0] ?? today;
    const offset =
      preferred &&
      start.toPlainYearMonth().until(preferred.toPlainYearMonth(), { largestUnit: "months" })
        .months;
    return preferred && offset !== undefined && offset >= 0 && offset < months ? preferred : start;
  });
  const moved = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();

  const visible = useMemo(
    () => Array.from({ length: months }, (_, index) => first.add({ months: index })),
    [first, months],
  );
  const last = visible[visible.length - 1] as Temporal.PlainYearMonth;

  // The day that takes Tab: the focused day when it is shown, else the first shown day.
  const inView = (date: Temporal.PlainDate) =>
    compare(date, first.toPlainDate({ day: 1 })) >= 0 &&
    compare(date, last.toPlainDate({ day: last.daysInMonth })) <= 0;
  const active = inView(focused) ? focused : first.toPlainDate({ day: 1 });

  const focusDay = (date: Temporal.PlainDate) =>
    root.current?.querySelector<HTMLElement>(`[data-date="${date.toString()}"]`)?.focus();

  useEffect(() => {
    if (moved.current) focusDay(focused);
    moved.current = false;
  }, [focused]);

  // Focuses the active day once, on mount.
  useEffect(() => {
    if (autoFocus) focusDay(active);
  }, []);

  /** Moves focus to `date`, scrolling the shown months to it when needed. */
  const move = (date: Temporal.PlainDate) => {
    const month = date.toPlainYearMonth();
    if (Temporal.PlainYearMonth.compare(month, first) < 0) setFirst(month);
    else if (Temporal.PlainYearMonth.compare(month, last) > 0) {
      setFirst(month.subtract({ months: months - 1 }));
    }
    moved.current = true;
    setFocused(date);
  };

  const emit = (next: { selected?: CalendarProps["selected"]; dates?: Temporal.PlainDate[] }) => {
    if (!onSelect) setOwn(next);
    onSelect?.(mode === "multiple" ? next.dates : next.selected);
  };

  const pick = (date: Temporal.PlainDate) => {
    setFocused(date);
    if (disabled?.(date)) return;
    if (mode === "single") return emit({ selected: date });
    if (mode === "multiple") {
      const has = dates.some((d) => d.equals(date));
      const next = has ? dates.filter((d) => !d.equals(date)) : [...dates, date].sort(compare);
      return emit({ dates: next });
    }
    if (!range || range.to || compare(date, range.from) < 0)
      return emit({ selected: { from: date } });
    if (crossesDisabled(range.from, date, disabled)) return onRangeRefused?.(date);
    emit({ selected: { from: range.from, to: date } });
  };

  /** Shift + arrow on an end of the range moves that end to `date`. */
  const extend = (date: Temporal.PlainDate): boolean => {
    if (!range) return false;
    const end = range.to ?? range.from;
    const fixed = same(focused, end) ? range.from : same(focused, range.from) ? end : undefined;
    if (!fixed) return false;
    if (disabled?.(date) || crossesDisabled(fixed, date, disabled)) {
      onRangeRefused?.(date);
      return true;
    }
    const [from, to] = compare(fixed, date) <= 0 ? [fixed, date] : [date, fixed];
    emit({ selected: { from, to } });
    move(date);
    return true;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const offset = weekOffset(focused, weekStart);
    const steps: Record<string, Temporal.DurationLike> = {
      ArrowLeft: { days: rtl ? 1 : -1 },
      ArrowRight: { days: rtl ? -1 : 1 },
      ArrowUp: { days: -7 },
      ArrowDown: { days: 7 },
      PageUp: event.shiftKey ? { years: -1 } : { months: -1 },
      PageDown: event.shiftKey ? { years: 1 } : { months: 1 },
      Home: { days: -offset },
      End: { days: 6 - offset },
    };
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    const next = focused.add(step);
    if (mode === "range" && event.shiftKey && event.key.startsWith("Arrow") && extend(next)) return;
    move(next);
  };

  const turn = (by: number) => {
    setFirst(first.add({ months: by }));
    setFocused(focused.add({ months: by }));
  };

  const longDay = (date: Temporal.PlainDate) =>
    formatDate(date, locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const weekdays = Array.from({ length: 7 }, (_, index) => {
    // 4 January 2026 is a Sunday.
    const date = Temporal.PlainDate.from({
      year: 2026,
      month: 1,
      day: 4 + ((weekStart + index) % 7),
    });
    const short = formatDate(date, locale, { weekday: "short" }).replace(/\.$/, "");
    const two = /^[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}]{3,}$/u.test(short);
    return {
      short: two ? short.slice(0, 2) : short,
      long: formatDate(date, locale, { weekday: "long" }),
    };
  });

  return (
    // biome-ignore lint/a11y/useSemanticElements: a group of month grids, not a form fieldset
    <div
      ref={root}
      data-slot="calendar"
      data-mode={mode}
      role="group"
      aria-label={ariaLabel}
      className={styles.root({ className })}
    >
      {visible.map((month, index) => {
        const labelId = `${id}-${index}`;
        const firstDay = month.toPlainDate({ day: 1 });
        const lead = weekOffset(firstDay, weekStart);
        const cells = [
          ...Array.from({ length: lead }, (_, n) => firstDay.subtract({ days: lead - n })),
          ...Array.from({ length: month.daysInMonth }, (_, n) => firstDay.add({ days: n })),
        ];
        const weeks = Array.from({ length: Math.ceil(cells.length / 7) }, (_, w) =>
          cells.slice(w * 7, w * 7 + 7),
        );
        return (
          <div key={month.toString()} data-slot="calendar-month" className={styles.month()}>
            <div className={styles.header()}>
              {index === 0 ? (
                <button
                  type="button"
                  aria-label="Previous month"
                  className={styles.nav()}
                  onClick={() => turn(-1)}
                >
                  <Chevron />
                </button>
              ) : (
                <span className={styles.spacer()} />
              )}
              <span id={labelId} aria-live="polite" className={styles.label()}>
                {formatDate(firstDay, locale, { month: "long", year: "numeric" })}
              </span>
              {index === visible.length - 1 ? (
                <button
                  type="button"
                  aria-label="Next month"
                  className={styles.nav()}
                  onClick={() => turn(1)}
                >
                  <Chevron next />
                </button>
              ) : (
                <span className={styles.spacer()} />
              )}
            </div>
            <table
              // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: a month is a date grid; arrows move focus between its day buttons
              role="grid"
              aria-labelledby={labelId}
              aria-multiselectable={mode === "single" ? undefined : true}
              className={styles.grid()}
              onKeyDown={onKeyDown}
            >
              <thead>
                <tr>
                  {weekdays.map((weekday) => (
                    <th
                      key={weekday.long}
                      scope="col"
                      abbr={weekday.long}
                      className={styles.weekday()}
                    >
                      {weekday.short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {weeks.map((week) => (
                  <tr key={week[0]?.toString()}>
                    {week.map((date) => {
                      if (date.month !== month.month) {
                        return (
                          <td key={date.toString()} aria-hidden="true" className={styles.cell()}>
                            <span data-day={date.day} className={styles.outside()} />
                          </td>
                        );
                      }
                      const isDisabled = disabled?.(date) ?? false;
                      const end = range?.to ?? range?.from;
                      const isEnd = same(date, range?.from) || same(date, range?.to);
                      const inRange = Boolean(
                        range?.to && compare(date, range.from) > 0 && compare(date, range.to) < 0,
                      );
                      const isSelected =
                        same(date, day) || isEnd || dates.some((d) => d.equals(date));
                      return (
                        // biome-ignore lint/a11y/useFocusableInteractive: the day button inside the cell takes focus
                        <td
                          key={date.toString()}
                          // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: a cell of the date grid
                          role="gridcell"
                          aria-selected={isSelected || inRange}
                          className={styles.cell()}
                        >
                          <button
                            type="button"
                            tabIndex={date.equals(active) ? 0 : -1}
                            data-slot="calendar-day"
                            data-date={date.toString()}
                            data-today={same(date, today) ? "" : undefined}
                            data-selected={isSelected ? "" : undefined}
                            data-in-range={inRange ? "" : undefined}
                            data-range-start={same(date, range?.from) ? "" : undefined}
                            data-range-end={range?.to && same(date, end) ? "" : undefined}
                            aria-current={same(date, today) ? "date" : undefined}
                            aria-disabled={isDisabled || undefined}
                            aria-label={longDay(date)}
                            className={styles.day()}
                            onClick={() => pick(date)}
                            onFocus={() => setFocused(date)}
                          >
                            {date.day}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}
