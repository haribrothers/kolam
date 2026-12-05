"use client";

import { useState } from "react";
import type { Temporal } from "temporal-polyfill";
import { Calendar, type DateRange, formatDate, formatDateSpan, useLocale } from ".";

/** Sundays are closed. */
const closed = (date: Temporal.PlainDate) => date.dayOfWeek === 7;

export function CalendarDemo() {
  const locale = useLocale();
  const [day, setDay] = useState<Temporal.PlainDate>();
  const [range, setRange] = useState<DateRange>();
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-2">
        <Calendar
          aria-label="Booking date"
          selected={day}
          onSelect={(value) => setDay(value as Temporal.PlainDate)}
          disabled={closed}
        />
        <p className="text-muted-foreground text-sm" aria-live="polite">
          {day ? `Booked for ${formatDate(day, locale)}` : "Pick a day. Sundays are closed."}
        </p>
      </section>
      <section className="flex flex-col gap-2">
        <Calendar
          aria-label="Stay"
          mode="range"
          months={2}
          selected={range}
          onSelect={(value) => setRange(value as DateRange)}
        />
        <p className="text-muted-foreground text-sm" aria-live="polite">
          {range?.to
            ? `Staying ${formatDateSpan(range.from, range.to, locale)}`
            : "Pick the first night, then the last."}
        </p>
      </section>
    </div>
  );
}
