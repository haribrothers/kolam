"use client";

import { useState } from "react";
import type { Temporal } from "temporal-polyfill";
import { useToday } from "../calendar";
import { DatePicker, type DatePickerProps, datePresets } from ".";

/** No check-ins on Sundays. */
const closed = (date: Temporal.PlainDate) => date.dayOfWeek === 7;

export function DatePickerDemo(preview: Partial<DatePickerProps>) {
  const today = useToday();
  const [checkIn, setCheckIn] = useState<Temporal.PlainDate | null>(null);
  return (
    <div className="flex max-w-sm flex-col gap-8">
      <div className="flex flex-col gap-2">
        <label htmlFor="date-picker-demo-check-in" className="font-medium text-sm">
          Check-in
        </label>
        <DatePicker
          id="date-picker-demo-check-in"
          value={checkIn}
          onValueChange={setCheckIn}
          disabled={closed}
          presets={today ? datePresets(today) : undefined}
          {...preview}
        />
        <p className="text-muted-foreground text-xs">Type a date, like "tomorrow", or pick one.</p>
      </div>
      <div className="flex flex-col gap-2">
        <span id="date-picker-demo-due" className="font-medium text-sm">
          Due date
        </span>
        <DatePicker variant="button" aria-labelledby="date-picker-demo-due" />
      </div>
    </div>
  );
}
