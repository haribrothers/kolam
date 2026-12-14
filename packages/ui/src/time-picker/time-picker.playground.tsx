"use client";

import { TimePicker, type TimePickerProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { step: 5 };

/** One TimePicker with exactly the props the docs preview sets. */
export function TimePickerPlayground(props: Partial<TimePickerProps>) {
  return (
    <div className="flex w-full max-w-xs flex-col">
      <TimePicker aria-label="Starts at" step={5} {...props} />
    </div>
  );
}
