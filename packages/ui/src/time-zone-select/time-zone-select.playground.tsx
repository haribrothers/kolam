"use client";

import { TimeZoneSelect, type TimeZoneSelectProps } from ".";

/** One TimeZoneSelect with exactly the props the docs preview sets. */
export function TimeZoneSelectPlayground(props: Partial<TimeZoneSelectProps>) {
  return (
    <div className="flex w-full max-w-xs flex-col">
      <TimeZoneSelect aria-label="Time zone" defaultValue="Asia/Kolkata" {...props} />
    </div>
  );
}
