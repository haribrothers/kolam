"use client";

import { useState } from "react";
import type { Temporal } from "temporal-polyfill";
import { useToday } from "../calendar";
import { type CompleteRange, DateRangePicker, type DateRangePickerProps, rangePresets } from ".";

export function DateRangePickerDemo(preview: Partial<DateRangePickerProps>) {
  const today = useToday();
  const [period, setPeriod] = useState<CompleteRange | null>(null);
  // The nights 9 and 10 days from now are booked.
  const booked = (date: Temporal.PlainDate) =>
    Boolean(today) && [9, 10].some((days) => today?.add({ days }).equals(date));
  return (
    <div className="flex max-w-sm flex-col gap-8">
      <div className="flex flex-col gap-2">
        <label htmlFor="date-range-picker-demo-period" className="font-medium text-sm">
          Report period
        </label>
        <DateRangePicker
          id="date-range-picker-demo-period"
          value={period}
          onValueChange={setPeriod}
          presets={today ? rangePresets(today) : undefined}
          maxDays={92}
          {...preview}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="date-range-picker-demo-stay" className="font-medium text-sm">
          Stay
        </label>
        <DateRangePicker id="date-range-picker-demo-stay" count="nights" disabled={booked} />
        <p className="text-muted-foreground text-xs">Struck-through nights are booked.</p>
      </div>
    </div>
  );
}
