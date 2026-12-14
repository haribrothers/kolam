"use client";

import { Temporal } from "temporal-polyfill";
import { RecurrenceEditor, type RecurrenceEditorProps } from ".";

const start = Temporal.PlainDate.from("2026-11-30");

/** One RecurrenceEditor with exactly the props the docs preview sets. */
export function RecurrenceEditorPlayground(props: Partial<RecurrenceEditorProps>) {
  return <RecurrenceEditor aria-label="Stand-up repeats" start={start} {...props} />;
}
