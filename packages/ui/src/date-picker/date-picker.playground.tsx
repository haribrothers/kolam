"use client";

import { DatePicker, type DatePickerProps } from ".";

/** One DatePicker with exactly the props the docs preview sets. */
export function DatePickerPlayground(props: Partial<DatePickerProps>) {
  return (
    <div className="flex w-full max-w-xs flex-col">
      <DatePicker aria-label="Check-in" {...props} />
    </div>
  );
}
