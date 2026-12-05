import { tv } from "tailwind-variants";
import type { Temporal } from "temporal-polyfill";

export const recurrenceEditorStyles = tv({
  slots: {
    root: "flex w-full max-w-90 flex-col gap-3 rounded-card border border-border bg-surface p-4 text-foreground text-sm",
    row: "flex flex-wrap items-center gap-2",
    label: "shrink-0 text-foreground text-sm",
    interval: "w-28 shrink-0",
    unit: "w-32 shrink-0",
    days: "flex flex-wrap gap-1.5",
    // Weekday chips: round, filled with the primary colour while on.
    day: [
      "size-8! min-w-8! rounded-full! px-0! text-xs",
      "pointer-coarse:size-touch-min! pointer-coarse:min-w-touch-min!",
      "aria-pressed:border-primary! aria-pressed:bg-primary! aria-pressed:text-primary-foreground! aria-pressed:hover:bg-primary-hover!",
    ],
    custom: "flex flex-wrap items-center gap-2 ps-6",
    count: "w-36 shrink-0",
    date: "w-44 shrink-0",
    note: "text-muted-foreground text-sm",
    summary:
      "flex items-start gap-2 rounded-control bg-muted px-3 py-2.5 text-foreground text-sm [&>svg]:mt-0.5 [&>svg]:size-icon-sm [&>svg]:shrink-0 [&>svg]:text-muted-foreground",
    error: "text-danger-text text-xs",
  },
});

export interface RecurrenceEditorProps {
  /** RRULE text, e.g. FREQ=WEEKLY;BYDAY=MO;COUNT=10. Use with `onValueChange` to control it. */
  value?: string;
  /** The rule at first, when the editor is not controlled. */
  defaultValue?: string;
  /** Runs with the RRULE text after each change. An unchanged rule gives back the text it got. */
  onValueChange?: (rrule: string) => void;
  /** The first occurrence; the summary lists the next dates from here. */
  start: Temporal.PlainDate;
  /**
   * `simple` offers the choices that follow from `start` ("On day 30", "On the last Monday");
   * `advanced` also lets people pick any day of the month, any "first Tuesday"-style day and the
   * month of a yearly rule.
   */
  variant?: "simple" | "advanced";
  disabled?: boolean;
  /** Classes for the panel. */
  className?: string;
  /** Names the panel for assistive technology; "Repeat" by default. */
  "aria-label"?: string;
}
