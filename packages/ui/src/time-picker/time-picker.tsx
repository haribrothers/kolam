"use client";

import {
  type KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Temporal } from "temporal-polyfill";
import { Popover, PopoverContent, PopoverTrigger } from "../popover";
import { type TimePickerProps, timePickerStyles } from "./styles";

type Segment = "hour" | "minute" | "period";

/** What the segments hold: the hour as shown (1–12 or 0–23) and minutes, as typed. */
interface Draft {
  hour: string;
  minute: string;
  pm: boolean;
}

/** 12 when the locale writes times with AM/PM, 24 otherwise. */
export function localeHourCycle(locale?: string): 12 | 24 {
  const { hourCycle } = new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions();
  return hourCycle === "h11" || hourCycle === "h12" ? 12 : 24;
}

const noSubscription = () => () => {};

const pad = (value: number) => String(value).padStart(2, "0");

/** "09:30 AM" on a 12-hour clock, "21:30" on a 24-hour one. */
export function formatTime(time: Temporal.PlainTime, cycle: 12 | 24): string {
  if (cycle === 24) return `${pad(time.hour)}:${pad(time.minute)}`;
  const hour = time.hour % 12 === 0 ? 12 : time.hour % 12;
  return `${pad(hour)}:${pad(time.minute)} ${time.hour < 12 ? "AM" : "PM"}`;
}

function toDraft(time: Temporal.PlainTime | null | undefined, cycle: 12 | 24): Draft {
  if (!time) return { hour: "", minute: "", pm: false };
  const hour = cycle === 24 ? time.hour : time.hour % 12 === 0 ? 12 : time.hour % 12;
  return { hour: pad(hour), minute: pad(time.minute), pm: time.hour >= 12 };
}

/** The message for an hour or minute out of range, or undefined when the draft is fine. */
function problem(draft: Draft, cycle: 12 | 24): string | undefined {
  const hour = draft.hour === "" ? undefined : Number(draft.hour);
  if (hour !== undefined && cycle === 24 && hour > 23) return "Hours go up to 23";
  if (hour !== undefined && cycle === 12 && hour > 12) return "Hours go up to 12";
  if (hour !== undefined && cycle === 12 && hour === 0) return "Hours start at 1";
  if (draft.minute !== "" && Number(draft.minute) > 59) return "Minutes go up to 59";
  return undefined;
}

function fromDraft(draft: Draft, cycle: 12 | 24): Temporal.PlainTime | null {
  if (draft.hour === "" || draft.minute === "" || problem(draft, cycle)) return null;
  const shown = Number(draft.hour);
  const hour = cycle === 24 ? shown : (shown % 12) + (draft.pm ? 12 : 0);
  return new Temporal.PlainTime(hour, Number(draft.minute));
}

/**
 * Picks a time by typing in segments ("09 : 30 AM"). Up/Down change the focused segment, Left/
 * Right move between segments, and typing fills them. The list variant also offers the times of
 * the day, `step` minutes apart. 12 or 24 hours follow the locale.
 */
export function TimePicker({
  value,
  defaultValue,
  onValueChange,
  hourCycle,
  step,
  variant = "segments",
  locale,
  size,
  disabled,
  invalid,
  error,
  name,
  id,
  defaultOpen,
  container,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  ...data
}: TimePickerProps) {
  // The server can't know the browser's locale, so it renders en-US hours (unless `locale` is
  // set) and the browser switches to its own after hydration.
  const localeCycle = useSyncExternalStore(
    noSubscription,
    () => localeHourCycle(locale),
    () => localeHourCycle(locale ?? "en-US"),
  );
  const cycle = hourCycle ?? localeCycle;
  const minuteStep = Math.max(1, Math.min(60, step ?? (variant === "list" ? 15 : 1)));
  const [draft, setDraft] = useState<Draft>(() => toDraft(value ?? defaultValue, cycle));
  // Shown hours follow a change of hour cycle, keeping the time.
  const shownCycle = useRef(cycle);
  if (shownCycle.current !== cycle) {
    const from = shownCycle.current;
    shownCycle.current = cycle;
    const time = fromDraft(draft, from);
    if (time) setDraft(toDraft(time, cycle));
  }
  const [open, setOpen] = useState(defaultOpen ?? false);
  const pending = useRef<Segment | null>(null);
  // The list lines up with the whole field, not just the clock button that opens it.
  const fieldRef = useRef<HTMLDivElement>(null);
  const emitted = useRef<string | null>((value ?? defaultValue)?.toString() ?? null);
  const segmentRefs = useRef<Partial<Record<Segment, HTMLSpanElement | null>>>({});
  const autoId = useId();
  const errorId = `${autoId}-error`;
  const order: Segment[] = cycle === 12 ? ["hour", "minute", "period"] : ["hour", "minute"];

  // A controlled value that changes from outside resets the segments.
  const external = value === undefined ? undefined : (value?.toString() ?? null);
  useEffect(() => {
    if (external === undefined || external === emitted.current) return;
    emitted.current = external;
    setDraft(toDraft(external ? Temporal.PlainTime.from(external) : null, cycle));
  }, [external, cycle]);

  const message = problem(draft, cycle);
  const shownError = message ?? error;

  // Keys can arrive faster than renders, so handlers read the latest draft from here.
  const latest = useRef(draft);
  latest.current = draft;

  const commit = useCallback(
    (next: Draft) => {
      latest.current = next;
      setDraft(next);
      if (pending.current) return;
      const time = fromDraft(next, cycle);
      const key = time?.toString() ?? null;
      if (key === emitted.current) return;
      emitted.current = key;
      onValueChange?.(time);
    },
    [cycle, onValueChange],
  );

  const focusSegment = (segment: Segment | undefined) => {
    if (segment) segmentRefs.current[segment]?.focus();
  };
  const move = (from: Segment, by: number) => focusSegment(order[order.indexOf(from) + by]);

  const maxHour = cycle === 24 ? 23 : 12;
  const stepHour = (by: 1 | -1) => {
    const draft = latest.current;
    const current = draft.hour === "" ? undefined : Math.min(Number(draft.hour), maxHour);
    let next: number;
    if (cycle === 24) {
      next = current === undefined ? (by > 0 ? 0 : 23) : (current + by + 24) % 24;
    } else {
      next = current === undefined ? (by > 0 ? 12 : 11) : ((current - 1 + by + 12) % 12) + 1;
    }
    commit({ ...draft, hour: pad(next) });
  };
  const stepMinute = (by: 1 | -1) => {
    const draft = latest.current;
    const last = 60 - (60 % minuteStep || minuteStep);
    const current = draft.minute === "" ? undefined : Math.min(Number(draft.minute), 59);
    let next: number;
    if (current === undefined) next = by > 0 ? 0 : last;
    else if (by > 0) next = (Math.floor(current / minuteStep) + 1) * minuteStep;
    else if (current % minuteStep) next = Math.floor(current / minuteStep) * minuteStep;
    else next = current - minuteStep;
    if (next > 59) next = 0;
    if (next < 0) next = last;
    commit({ ...draft, minute: pad(next) });
  };

  const typeDigit = (segment: "hour" | "minute", digit: string) => {
    const draft = latest.current;
    const max = segment === "hour" ? maxHour : 59;
    const previous = draft[segment];
    if (pending.current === segment && previous.length === 1) {
      pending.current = null;
      const next = { ...draft, [segment]: previous + digit };
      commit(next);
      if (!problem(next, cycle)) move(segment, 1);
      return;
    }
    if (Number(digit) * 10 > max) {
      pending.current = null;
      const next = { ...draft, [segment]: pad(Number(digit)) };
      commit(next);
      if (!problem(next, cycle)) move(segment, 1);
      return;
    }
    pending.current = segment;
    commit({ ...draft, [segment]: digit });
  };

  const onKeyDown = (segment: Segment) => (event: KeyboardEvent<HTMLSpanElement>) => {
    if (disabled) return;
    const draft = latest.current;
    const { key } = event;
    const handled = () => event.preventDefault();
    if (key === "ArrowLeft" || key === "ArrowRight") {
      handled();
      pending.current = null;
      move(segment, key === "ArrowLeft" ? -1 : 1);
      return;
    }
    if (key === "ArrowUp" || key === "ArrowDown") {
      handled();
      pending.current = null;
      const by = key === "ArrowUp" ? 1 : -1;
      if (segment === "hour") stepHour(by);
      else if (segment === "minute") stepMinute(by);
      else commit({ ...draft, pm: !draft.pm });
      return;
    }
    if (key === "Backspace" || key === "Delete") {
      handled();
      pending.current = null;
      if (segment !== "period") commit({ ...draft, [segment]: "" });
      return;
    }
    if (segment === "period") {
      const letter = key.toLowerCase();
      if (letter === "a" || letter === "p") {
        handled();
        commit({ ...draft, pm: letter === "p" });
      }
      return;
    }
    if (/^\d$/.test(key)) {
      handled();
      typeDigit(segment, key);
    }
  };

  const time = fromDraft(draft, cycle);
  const describedBy =
    [ariaDescribedBy, shownError ? errorId : undefined].filter(Boolean).join(" ") || undefined;
  const styles = timePickerStyles({ size });

  const segmentProps = (segment: Segment) => ({
    ref: (element: HTMLSpanElement | null) => {
      segmentRefs.current[segment] = element;
    },
    tabIndex: disabled ? -1 : 0,
    "data-slot": `time-picker-${segment}`,
    "aria-describedby": describedBy,
    "aria-invalid": invalid || Boolean(shownError) || undefined,
    "aria-disabled": disabled || undefined,
    onKeyDown: onKeyDown(segment),
    onBlur: () => {
      pending.current = null;
      commit(latest.current);
    },
    className: styles.segment(),
  });
  const hourText = draft.hour === "" ? undefined : draft.hour.padStart(2, "0");
  const minuteText = draft.minute === "" ? undefined : draft.minute.padStart(2, "0");

  return (
    <div data-slot="time-picker" className={styles.root({ className })}>
      {/* biome-ignore lint/a11y/useSemanticElements: the field holds segments, not a form fieldset */}
      <div
        ref={fieldRef}
        role="group"
        id={id}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        data-slot="time-picker-field"
        data-disabled={disabled ? "" : undefined}
        className={styles.field()}
        {...data}
      >
        <div className={styles.segments()} dir="ltr">
          <span
            role="spinbutton"
            {...segmentProps("hour")}
            aria-label="Hours"
            aria-valuemin={cycle === 24 ? 0 : 1}
            aria-valuemax={maxHour}
            aria-valuenow={hourText === undefined ? undefined : Number(draft.hour)}
            aria-valuetext={hourText ?? "Empty"}
            data-placeholder={hourText === undefined ? "" : undefined}
          >
            {hourText ?? "--"}
          </span>
          <span aria-hidden="true" className={styles.separator()}>
            :
          </span>
          <span
            role="spinbutton"
            {...segmentProps("minute")}
            aria-label="Minutes"
            aria-valuemin={0}
            aria-valuemax={59}
            aria-valuenow={minuteText === undefined ? undefined : Number(draft.minute)}
            aria-valuetext={minuteText ?? "Empty"}
            data-placeholder={minuteText === undefined ? "" : undefined}
          >
            {minuteText ?? "--"}
          </span>
          {cycle === 12 ? (
            <span
              role="spinbutton"
              {...segmentProps("period")}
              aria-label="AM or PM"
              aria-valuemin={0}
              aria-valuemax={1}
              aria-valuenow={draft.pm ? 1 : 0}
              aria-valuetext={draft.pm ? "PM" : "AM"}
              className={`${styles.segment()} ms-1.5`}
            >
              {draft.pm ? "PM" : "AM"}
            </span>
          ) : null}
        </div>
        {variant === "list" ? (
          <Popover
            open={open}
            onOpenChange={setOpen}
            align="start"
            anchor={fieldRef}
            container={container}
          >
            <PopoverTrigger
              variant="ghost"
              size="icon"
              disabled={disabled}
              aria-label="Show times"
              className={styles.trigger()}
            >
              <ClockIcon />
            </PopoverTrigger>
            <PopoverContent aria-label="Times" className={styles.popup()}>
              <TimeList
                selected={time}
                step={minuteStep}
                cycle={cycle}
                className={styles.list()}
                optionClassName={styles.option()}
                checkClassName={styles.check()}
                onPick={(picked) => {
                  pending.current = null;
                  commit(toDraft(picked, cycle));
                  setOpen(false);
                }}
              />
            </PopoverContent>
          </Popover>
        ) : (
          <span className={styles.icon()}>
            <ClockIcon />
          </span>
        )}
      </div>
      {name ? <input type="hidden" name={name} value={time ? formatTime(time, 24) : ""} /> : null}
      {shownError ? (
        <p id={errorId} className={styles.error()}>
          <ErrorIcon />
          {shownError}
        </p>
      ) : null}
    </div>
  );
}

/** The times of the day, `step` minutes apart, as a listbox. Up/Down/Home/End move, Enter picks. */
function TimeList({
  selected,
  step,
  cycle,
  className,
  optionClassName,
  checkClassName,
  onPick,
}: {
  selected: Temporal.PlainTime | null;
  step: number;
  cycle: 12 | 24;
  className: string;
  optionClassName: string;
  checkClassName: string;
  onPick: (time: Temporal.PlainTime) => void;
}) {
  const times = useMemo(
    () =>
      Array.from(
        { length: Math.ceil((24 * 60) / step) },
        (_, i) => new Temporal.PlainTime(Math.floor((i * step) / 60), (i * step) % 60),
      ),
    [step],
  );
  const selectedIndex = selected ? times.findIndex((t) => t.equals(selected)) : -1;
  // Without an exact match, the first time after the value takes focus.
  const startIndex =
    selectedIndex >= 0
      ? selectedIndex
      : selected
        ? Math.max(
            0,
            times.findIndex((t) => Temporal.PlainTime.compare(t, selected) > 0),
          )
        : 0;
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const option = listRef.current?.querySelectorAll<HTMLElement>("[role=option]")[startIndex];
    option?.scrollIntoView?.({ block: "nearest" });
  }, [startIndex]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const options = [...(listRef.current?.querySelectorAll<HTMLElement>("[role=option]") ?? [])];
    const index = options.indexOf(document.activeElement as HTMLElement);
    const go = (next: number) => {
      event.preventDefault();
      const target = options[Math.max(0, Math.min(options.length - 1, next))];
      target?.focus();
      target?.scrollIntoView?.({ block: "nearest" });
    };
    if (event.key === "ArrowDown") go(index + 1);
    else if (event.key === "ArrowUp") go(index - 1);
    else if (event.key === "Home") go(0);
    else if (event.key === "End") go(options.length - 1);
    else if ((event.key === "Enter" || event.key === " ") && index >= 0) {
      event.preventDefault();
      onPick(times[index] as Temporal.PlainTime);
    }
  };

  return (
    <div
      ref={listRef}
      role="listbox"
      aria-label="Times"
      tabIndex={-1}
      data-slot="time-picker-list"
      className={className}
    >
      {times.map((time, i) => (
        <div
          key={time.toString()}
          role="option"
          aria-selected={i === selectedIndex}
          tabIndex={i === startIndex ? 0 : -1}
          data-slot="time-picker-option"
          className={optionClassName}
          onClick={() => onPick(time)}
          onKeyDown={onKeyDown}
        >
          {i === selectedIndex ? (
            <span className={checkClassName}>
              <CheckIcon />
            </span>
          ) : null}
          {formatTime(time, cycle)}
        </div>
      ))}
    </div>
  );
}

function ClockIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12l5 5 9-11" />
    </svg>
  );
}

function ErrorIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9l6 6M15 9l-6 6" />
    </svg>
  );
}
