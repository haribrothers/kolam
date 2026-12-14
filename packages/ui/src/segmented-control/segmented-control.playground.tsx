"use client";

import { SegmentedControl, type SegmentedControlProps } from ".";

const ranges = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

/** One SegmentedControl with exactly the props the docs preview sets. */
export function SegmentedControlPlayground(props: Partial<SegmentedControlProps>) {
  return (
    <SegmentedControl aria-label="Calendar range" options={ranges} defaultValue="week" {...props} />
  );
}
