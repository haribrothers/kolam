import {
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { tv } from "tailwind-variants";
import { Temporal } from "temporal-polyfill";
import {
  controlHeight,
  disabledControl,
  fieldSurface,
  focusRing,
  focusRingLayered,
  overlayRadius,
  overlaySurface,
  touchHitArea,
  touchTarget,
} from "../../system/control";
import { dateFormatHint, formatDate, parseDate, useLocale, useToday } from "../calendar";

export const datePickerStyles = tv({
  slots: {
    root: "flex w-full flex-col",
    // A date takes its reading order from its own text, so "18 Nov 2026" stays in that order
    // right to left.
    field: "w-full [&_input]:[unicode-bidi:plaintext]",
    // The calendar button sits in the field's start slot, which ignores the pointer itself.
    button: [
      "relative pointer-events-auto -ms-1.5 inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-badge text-muted-foreground",
      touchHitArea,
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-hover hover:text-foreground",
      "[&_svg]:size-icon-md",
      focusRing,
    ],
    // The button-only variant: a field-like button that shows the date.
    trigger: [
      "flex w-full cursor-pointer items-center gap-2 px-3 text-start text-foreground text-sm [&>span]:[unicode-bidi:plaintext]",
      fieldSurface,
      "transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard hover:border-input-hover",
      "[&_svg]:size-icon-md [&_svg]:shrink-0 [&_svg]:text-muted-foreground",
      focusRingLayered,
      disabledControl,
      touchTarget,
    ],
    placeholder: "text-placeholder",
    positioner: "z-(--z-modal) outline-none",
    popup: [
      "relative z-(--z-modal) flex gap-3 p-3 text-foreground text-sm outline-none",
      overlayRadius,
      overlaySurface,
      "transition-[opacity,translate] duration-(--duration-base) ease-enter",
      "starting:opacity-0 data-starting-style:opacity-0 data-ending-style:opacity-0",
      "motion-safe:data-[side=bottom]:starting:-translate-y-1 motion-safe:data-[side=bottom]:data-starting-style:-translate-y-1",
      "motion-safe:data-[side=top]:starting:translate-y-1 motion-safe:data-[side=top]:data-starting-style:translate-y-1",
    ],
    presets: "flex w-32 shrink-0 flex-col gap-0.5 border-border border-e pe-3",
    preset: [
      "flex h-8 shrink-0 cursor-pointer items-center rounded-badge px-2 text-start text-foreground text-sm pointer-coarse:h-11",
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-hover aria-pressed:bg-hover aria-pressed:font-medium",
      focusRing,
      disabledControl,
    ],
    error:
      "mt-1.5 flex items-center gap-1.5 text-danger-text text-xs [&_svg]:size-3.5 [&_svg]:shrink-0",
  },
  variants: {
    size: {
      sm: { trigger: controlHeight.sm, button: "size-6" },
      md: { trigger: controlHeight.md },
      lg: { trigger: `${controlHeight.lg} text-base` },
    },
  },
  defaultVariants: { size: "md" },
});

export interface DatePickerProps {
  /** The date, or null for none. With it the picker is controlled. */
  value?: Temporal.PlainDate | null;
  /** The date at first, when the picker is not controlled. */
  defaultValue?: Temporal.PlainDate | null;
  /** Called with the new date when one is picked or typed, or null when the field is cleared. */
  onValueChange?: (date: Temporal.PlainDate | null) => void;
  /** Quick picks shown next to the calendar, such as `datePresets(today)`. */
  presets?: { label: string; value: Temporal.PlainDate }[];
  /** Days that can't be picked or typed. */
  disabled?: (date: Temporal.PlainDate) => boolean;
  /** A field you can type into with a calendar button, or a button only. */
  variant?: "input" | "button";
  /** sm 32 px, md follows the density (38 px by default), lg 44 px. */
  size?: "sm" | "md" | "lg";
  /** A BCP 47 locale for the format, names and week start. Defaults to the device's language. */
  locale?: string;
  /** 0 Sunday, 1 Monday, 6 Saturday. Defaults to the locale's first day of the week. */
  weekStartsOn?: 0 | 1 | 6;
  /** Today, for "today", "tomorrow" and the calendar's ring. Defaults to the device's date. */
  today?: Temporal.PlainDate;
  /** Defaults to the locale's format, such as "DD/MM/YYYY". */
  placeholder?: string;
  /** Submits the date with a form, as an ISO string ("2026-11-18"). */
  name?: string;
  /** Marks the field invalid, besides the picker's own checks. */
  invalid?: boolean;
  id?: string;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  /** Opens the calendar at first. */
  defaultOpen?: boolean;
  /** Where the popup renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  /** Data attributes go to the field (or the button). */
  [dataAttribute: `data-${string}`]: string | undefined;
}

/** The usual quick picks: today, tomorrow, next Monday and in two weeks. */
export function datePresets(
  today: Temporal.PlainDate,
): { label: string; value: Temporal.PlainDate }[] {
  return [
    { label: "Today", value: today },
    { label: "Tomorrow", value: today.add({ days: 1 }) },
    { label: "Next Monday", value: today.add({ days: 8 - today.dayOfWeek }) },
    { label: "In 2 weeks", value: today.add({ weeks: 2 }) },
  ];
}

const sameDay = (
  a: Temporal.PlainDate | null | undefined,
  b: Temporal.PlainDate | null | undefined,
) => (a && b ? a.equals(b) : a === b);

/** The active day of an open calendar, which takes focus when the popup opens. */
export const activeDay = (popup: HTMLElement | null) =>
  popup?.querySelector<HTMLElement>('[data-slot="calendar-day"][tabindex="0"]') ?? null;

/**
 * The picker's state, shared by both primitives: the typed text, the committed date and the
 * check that runs when the field loses focus.
 */
export function useDatePicker(props: DatePickerProps) {
  const locale = useLocale(props.locale);
  const today = useToday(props.today);
  const [own, setOwn] = useState(props.defaultValue ?? null);
  const value = props.value !== undefined ? props.value : own;
  const shown = value ? formatDate(value, locale) : "";
  const [text, setText] = useState(shown);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpenState] = useState(props.defaultOpen ?? false);
  // Focus moves into the calendar only when the person opened it, not when it starts open.
  const interacted = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // Opening from the keyboard moves focus into the calendar without committing the typed text.
  const keepText = useRef(false);
  const errorId = useId();
  const valueId = useId();

  // A new value from outside (or the device's locale after hydration) replaces the text.
  useEffect(() => {
    setText(shown);
    setError(null);
  }, [shown]);

  const setOpen = useCallback((next: boolean) => {
    if (!next) keepText.current = false;
    interacted.current = true;
    setOpenState(next);
  }, []);

  const change = (date: Temporal.PlainDate | null) => {
    if (props.value === undefined) setOwn(date);
    if (!sameDay(date, value)) props.onValueChange?.(date);
    setText(date ? formatDate(date, locale) : "");
    setError(null);
  };

  const parse = (typed: string) =>
    parseDate(typed, { locale, today: today ?? Temporal.Now.plainDateISO() });

  /** Checks what the field holds now and keeps it as the value when it reads as a date. */
  const commit = (typed: string) => {
    const result = parse(typed);
    if (!result) return change(null);
    if ("error" in result) return setError(result.error);
    if (props.disabled?.(result.date)) {
      return setError(`${formatDate(result.date, locale)} isn't available. Pick another date.`);
    }
    change(result.date);
  };

  /** The day the calendar shows as picked: what the text says, else the value. */
  const typed = parse(text);
  const draft = typed && "date" in typed ? typed.date : value;

  return {
    locale,
    today,
    value,
    draft,
    error,
    errorId,
    open,
    setOpen,
    inputRef,
    hint: dateFormatHint(locale),
    interacted,
    valueId,
    /** The field's name, description (with the error when there is one) and data attributes. */
    fieldProps: {
      ...Object.fromEntries(Object.entries(props).filter(([key]) => key.startsWith("data-"))),
      id: props.id,
      "aria-label": props["aria-label"],
      // The button-only variant is named by its label and the date it shows.
      "aria-labelledby":
        props["aria-labelledby"] && props.variant === "button"
          ? `${props["aria-labelledby"]} ${valueId}`
          : props["aria-labelledby"],
      "aria-describedby":
        [props["aria-describedby"], error ? errorId : undefined].filter(Boolean).join(" ") ||
        undefined,
    },
    shown,
    pick: (date: Temporal.PlainDate) => {
      change(date);
      setOpen(false);
    },
    inputProps: {
      value: text,
      onChange: (event: ChangeEvent<HTMLInputElement>) => setText(event.currentTarget.value),
      onBlur: (event: FocusEvent<HTMLInputElement>) => {
        if (keepText.current) keepText.current = false;
        else commit(event.currentTarget.value);
      },
      onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "ArrowDown") {
          event.preventDefault();
          keepText.current = true;
          setOpen(true);
        } else if (event.key === "Enter") commit(event.currentTarget.value);
      },
    },
  };
}
