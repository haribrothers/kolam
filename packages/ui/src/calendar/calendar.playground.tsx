"use client";

import { Calendar, type CalendarProps } from ".";

/** One Calendar picking a day, with exactly the props the docs preview sets. */
export function CalendarPlayground(props: Partial<CalendarProps>) {
  return <Calendar aria-label="Booking date" {...props} />;
}
