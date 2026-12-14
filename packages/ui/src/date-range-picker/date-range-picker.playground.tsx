"use client";

import { DateRangePicker, type DateRangePickerProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { maxDays: 92 };

/** One DateRangePicker with exactly the props the docs preview sets. */
export function DateRangePickerPlayground(props: Partial<DateRangePickerProps>) {
  return (
    <div className="flex w-full max-w-xs flex-col">
      <DateRangePicker aria-label="Report period" maxDays={92} {...props} />
    </div>
  );
}
