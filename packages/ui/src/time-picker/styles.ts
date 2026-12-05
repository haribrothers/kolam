import type { ReactNode } from "react";
import { tv } from "tailwind-variants";
import type { Temporal } from "temporal-polyfill";
import { controlHeight, fieldFocusWithin, touchHitArea, touchTarget } from "../../system/control";

export const timePickerStyles = tv({
  slots: {
    root: "inline-flex min-w-0 flex-col gap-1.5",
    // The group draws the field, so the focus halo follows focus into any segment.
    field: [
      "inline-flex w-fit min-w-36 items-center gap-2 rounded-control border border-input bg-surface ps-3 pe-1.5 text-foreground tabular-nums",
      "transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard hover:border-input-hover",
      fieldFocusWithin,
      "has-aria-invalid:border-danger has-aria-invalid:shadow-invalid-halo",
      "data-disabled:pointer-events-none data-disabled:opacity-(--opacity-disabled)",
      touchTarget,
    ],
    segments: "flex flex-1 items-center",
    segment: [
      "rounded-xs px-0.5 text-center outline-none caret-transparent",
      "focus:bg-accent-subtle focus:text-accent-text",
      "data-placeholder:text-placeholder",
    ],
    separator: "px-0.5 text-muted-foreground",
    icon: "flex size-7 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-icon-sm",
    trigger: [
      "size-7! min-h-0! min-w-0! shrink-0 px-0! text-muted-foreground [&_svg]:size-icon-sm",
      touchHitArea,
    ],
    // As wide as the field it lines up with (Base UI and Radix each expose its width).
    popup: "w-[var(--anchor-width,var(--radix-popover-trigger-width))]! min-w-0! max-w-none! p-1!",
    list: "flex max-h-60 flex-col overflow-y-auto overscroll-contain outline-none",
    // A time takes its reading order from its own text, so "09:30 AM" stays in that order
    // right to left, the same as in the field.
    option: [
      "relative flex w-full cursor-default select-none items-center rounded-badge py-1.5 ps-8 pe-3 text-sm tabular-nums outline-none [unicode-bidi:plaintext]",
      "hover:bg-hover focus-visible:bg-hover",
    ],
    check: "absolute start-2 flex size-icon-sm items-center justify-center [&_svg]:size-full",
    error: "flex items-center gap-1.5 text-danger-text text-xs [&_svg]:size-3.5 [&_svg]:shrink-0",
  },
  variants: {
    size: {
      sm: { field: `${controlHeight.sm} text-sm` },
      md: { field: `${controlHeight.md} text-sm` },
      lg: { field: `${controlHeight.lg} text-base` },
    },
  },
  defaultVariants: { size: "md" },
});

export interface TimePickerProps {
  /** The time, or null when the field is empty. Leave it out for an uncontrolled picker. */
  value?: Temporal.PlainTime | null;
  /** The time at first, when the picker is not controlled. */
  defaultValue?: Temporal.PlainTime | null;
  /** Runs with the new time once every segment holds a valid value, or null when cleared. */
  onValueChange?: (time: Temporal.PlainTime | null) => void;
  /** 12 shows an AM/PM segment, 24 runs 00 to 23. Follows the locale when left out. */
  hourCycle?: 12 | 24;
  /** Minutes per Up/Down press on the minutes, and between the times in the list. */
  step?: number;
  /** `list` adds a button that opens the times of the day, `step` apart (15 minutes by default). */
  variant?: "segments" | "list";
  /** The locale that decides 12 or 24 hours. Defaults to the browser's. */
  locale?: string;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  /** Marks the field invalid (aria-invalid and the danger border). */
  invalid?: boolean;
  /** An error under the field. The picker shows its own, such as "Hours go up to 23", first. */
  error?: ReactNode;
  /** Submits the time as HH:MM with its form under this name. */
  name?: string;
  /** The field's id, for `aria-labelledby` and the like. */
  id?: string;
  /** Opens the list at first (list variant). */
  defaultOpen?: boolean;
  /** Where the list renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  /** Classes for the root. */
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  /** Data attributes go to the field. */
  [dataAttribute: `data-${string}`]: string | undefined;
}
