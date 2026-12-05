"use client";

import { Popover as BasePopover } from "@base-ui/react/popover";
import { useEffect, useId, useRef, useState } from "react";
import { Temporal } from "temporal-polyfill";
import { Button } from "../button";
import {
  Calendar,
  crossesDisabled,
  type DateRange,
  dateFormatHint,
  formatDate,
  formatDateSpan,
  useLocale,
  useToday,
} from "../calendar";
import {
  type CompleteRange,
  countRange,
  type DateRangePickerProps,
  dateRangePickerStyles,
  formatRange,
  parseRange,
  rangeDays,
} from "./styles";

function CalendarIcon() {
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
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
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

const sameRange = (a: DateRange | null | undefined, b: DateRange | null | undefined) =>
  a && b ? a.from.equals(b.from) && Boolean(a.to && b.to?.equals(a.to)) : a === b;

/**
 * A start and end date: typed into the field ("9 Nov – 14 Nov 2026") or picked on two months side
 * by side, with presets. In the popover the first pick sets the start and the second the end;
 * Shift + arrows move an end; "Apply" keeps the range and "Cancel" drops it. Ranges that cross a
 * disabled day, or run longer than `maxDays`, are refused.
 */
export function DateRangePicker(props: DateRangePickerProps) {
  const {
    presets,
    maxDays,
    count = "days",
    disabled,
    size,
    weekStartsOn,
    className,
    placeholder,
  } = props;
  const locale = useLocale(props.locale);
  const today = useToday(props.today);
  const styles = dateRangePickerStyles({ size });
  const [own, setOwn] = useState(props.defaultValue ?? null);
  const value = props.value !== undefined ? props.value : own;
  const shown = value ? formatRange(value, locale) : "";
  const [text, setText] = useState(shown);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpenState] = useState(props.defaultOpen ?? false);
  const [draft, setDraft] = useState<DateRange | undefined>(value ?? undefined);
  const [notice, setNotice] = useState("");
  // A preset shows its months: the calendars start again from the preset's start.
  const [view, setView] = useState(0);
  const anchor = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const reason = useRef("");
  const keepText = useRef(false);
  const interacted = useRef(false);
  const errorId = useId();
  const hint = dateFormatHint(locale);

  useEffect(() => {
    setText(shown);
    setError(null);
  }, [shown]);

  const parse = (typed: string) =>
    parseRange(typed, { locale, today: today ?? Temporal.Now.plainDateISO() });

  const setOpen = (next: boolean) => {
    interacted.current = true;
    if (next) {
      const typed = keepText.current ? parse(text) : null;
      setDraft(typed && "range" in typed ? typed.range : (value ?? undefined));
      setNotice("");
    } else keepText.current = false;
    setOpenState(next);
  };

  /** Why a whole range can't be used, or null when it can. */
  const check = (range: CompleteRange): string | null => {
    if (crossesDisabled(range.from, range.to, disabled)) {
      return "The range includes days that aren't available";
    }
    if (maxDays && rangeDays(range) > maxDays) return `Pick ${maxDays} days or fewer`;
    return null;
  };

  const change = (range: CompleteRange | null) => {
    if (props.value === undefined) setOwn(range);
    if (!sameRange(range, value)) props.onValueChange?.(range);
    setText(range ? formatRange(range, locale) : "");
    setError(null);
  };

  /** Checks what the field holds now and keeps it as the value when it reads as a range. */
  const commit = (typed: string) => {
    const result = parse(typed);
    if (!result) return change(null);
    if ("error" in result) return setError(result.error);
    const problem = check(result.range);
    if (problem) return setError(problem);
    change(result.range);
  };

  // While only the start is picked, days further than `maxDays` from it can't be the end.
  const dayDisabled = (date: Temporal.PlainDate) =>
    Boolean(disabled?.(date)) ||
    Boolean(
      maxDays &&
        draft &&
        !draft.to &&
        Math.abs(draft.from.until(date, { largestUnit: "days" }).days) >= maxDays,
    );

  const complete = draft?.to ? { from: draft.from, to: draft.to } : null;
  const matching = presets?.find((preset) =>
    sameRange(draft, { from: preset.range[0], to: preset.range[1] }),
  );
  const summary = complete
    ? `${formatDateSpan(complete.from, complete.to, locale)} · ${countRange(complete, count)}`
    : draft
      ? `${formatDate(draft.from, locale, { day: "numeric", month: "short" })} · Pick the end date`
      : "Pick the start date";
  const describedBy = [props["aria-describedby"], error ? errorId : undefined]
    .filter(Boolean)
    .join(" ");

  return (
    <div data-slot="date-range-picker" className={styles.root({ className })}>
      <BasePopover.Root
        open={open}
        onOpenChange={(next, details) => {
          reason.current = details.reason;
          setOpen(next);
        }}
      >
        <div ref={anchor} className={styles.field()}>
          <input
            ref={input}
            type="text"
            autoComplete="off"
            {...Object.fromEntries(
              Object.entries(props).filter(([key]) => key.startsWith("data-")),
            )}
            id={props.id}
            aria-label={props["aria-label"]}
            aria-labelledby={props["aria-labelledby"]}
            aria-describedby={describedBy || undefined}
            aria-invalid={props.invalid || Boolean(error) || undefined}
            placeholder={placeholder ?? `${hint} – ${hint}`}
            className={styles.input()}
            value={text}
            onChange={(event) => setText(event.currentTarget.value)}
            onBlur={(event) => {
              if (keepText.current) keepText.current = false;
              else commit(event.currentTarget.value);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                keepText.current = true;
                setOpen(true);
              } else if (event.key === "Enter") commit(event.currentTarget.value);
            }}
          />
          <span className={styles.start()}>
            <BasePopover.Trigger aria-label="Open calendar" className={styles.button()}>
              <CalendarIcon />
            </BasePopover.Trigger>
          </span>
        </div>
        <BasePopover.Portal container={props.container ?? undefined}>
          <BasePopover.Positioner
            anchor={anchor}
            side="bottom"
            align="start"
            sideOffset={4}
            collisionPadding={8}
            className={styles.positioner()}
          >
            <BasePopover.Popup
              ref={popup}
              data-slot="date-range-picker-popup"
              aria-label="Choose dates"
              className={styles.popup()}
              initialFocus={() =>
                interacted.current
                  ? (popup.current?.querySelector<HTMLElement>(
                      '[data-slot="calendar-day"][tabindex="0"]',
                    ) ?? true)
                  : false
              }
              finalFocus={() =>
                reason.current === "outside-press" ? false : input.current || true
              }
            >
              <div className={styles.body()}>
                {presets?.length ? (
                  // biome-ignore lint/a11y/useSemanticElements: a set of buttons, not a form fieldset
                  <div role="group" aria-label="Presets" className={styles.presets()}>
                    {presets.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        aria-pressed={preset === matching}
                        className={styles.preset()}
                        onClick={() => {
                          setDraft({ from: preset.range[0], to: preset.range[1] });
                          setView((n) => n + 1);
                          setNotice("");
                        }}
                      >
                        {preset.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      aria-pressed={!matching}
                      className={styles.preset()}
                      onClick={() =>
                        popup.current
                          ?.querySelector<HTMLElement>('[data-slot="calendar-day"][tabindex="0"]')
                          ?.focus()
                      }
                    >
                      Custom
                    </button>
                  </div>
                ) : null}
                <Calendar
                  key={view}
                  mode="range"
                  months={2}
                  selected={draft}
                  onSelect={(range) => {
                    setDraft(range as DateRange);
                    setNotice("");
                  }}
                  onRangeRefused={() =>
                    setNotice("That range includes days that aren't available. Pick another end.")
                  }
                  disabled={dayDisabled}
                  defaultMonth={draft?.from}
                  locale={locale}
                  today={today}
                  weekStartsOn={weekStartsOn}
                />
              </div>
              <div className={styles.footer()}>
                <p
                  data-slot="date-range-picker-summary"
                  aria-live="polite"
                  className={styles.summary()}
                >
                  {notice || summary}
                </p>
                <div className={styles.actions()}>
                  <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    disabled={!complete}
                    onClick={() => {
                      if (!complete) return;
                      change(complete);
                      setOpen(false);
                    }}
                  >
                    Apply
                  </Button>
                </div>
              </div>
            </BasePopover.Popup>
          </BasePopover.Positioner>
        </BasePopover.Portal>
      </BasePopover.Root>
      <div aria-live="polite">
        {error ? (
          <p id={errorId} className={styles.error()}>
            <ErrorIcon />
            {error}
          </p>
        ) : null}
      </div>
      {props.name ? (
        <input
          type="hidden"
          name={props.name}
          value={value ? `${value.from.toString()}/${value.to.toString()}` : ""}
        />
      ) : null}
    </div>
  );
}
