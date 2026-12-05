"use client";

import { useEffect, useRef, useState } from "react";
import { Temporal } from "temporal-polyfill";
import {
  describeRRule,
  type Frequency,
  formatShortDate,
  nextOccurrences,
  ordinalWord,
  parseRRule,
  type RecurrenceRule,
  sameRule,
  type Weekday,
  weekdayName,
  weekdayOf,
  weekdays,
  writeRRule,
} from "../../lib/recurrence/recurrence";
import { DatePicker } from "../date-picker";
import { NumberField } from "../number-field";
import { RadioGroup, RadioGroupItem } from "../radio-group";
import { SegmentedControl } from "../segmented-control";
import { Select, SelectItem } from "../select";
import { Toggle } from "../toggle";
import { type RecurrenceEditorProps, recurrenceEditorStyles } from "./styles";

const unitNames: Record<Frequency, string> = {
  DAILY: "day",
  WEEKLY: "week",
  MONTHLY: "month",
  YEARLY: "year",
  HOURLY: "hour",
  MINUTELY: "minute",
  SECONDLY: "second",
};
const units: Frequency[] = ["DAILY", "WEEKLY", "MONTHLY", "YEARLY"];
const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const weekdaySet: Weekday[] = ["MO", "TU", "WE", "TH", "FR"];

/** A "first Monday"-style day: a position and one or more weekdays. */
interface NthDay {
  n: number;
  days: Weekday[];
}

const startRule = (start: Temporal.PlainDate): RecurrenceRule => ({
  freq: "WEEKLY",
  byDay: [{ day: weekdayOf(start) }],
});

function read(text: string | undefined, start: Temporal.PlainDate) {
  if (!text) return { rule: startRule(start) };
  try {
    return { rule: parseRRule(text) };
  } catch (error) {
    return { rule: startRule(start), error: (error as Error).message };
  }
}

/** The parts every frequency keeps: the interval, the end, the week start and times of day. */
function base(rule: RecurrenceRule, freq: Frequency = rule.freq): RecurrenceRule {
  const { interval, count, until, wkst, byHour, byMinute, bySecond } = rule;
  const kept: Record<string, unknown> = {
    interval,
    count,
    until,
    wkst,
    byHour,
    byMinute,
    bySecond,
  };
  for (const key of Object.keys(kept)) if (kept[key] === undefined) delete kept[key];
  return { ...kept, freq } as RecurrenceRule;
}

const sameSet = (a: Weekday[], b: Weekday[]) =>
  a.length === b.length && a.every((day) => b.includes(day));

/** "Monday", "weekday", "day" or "weekend day". */
function daysLabel(days: Weekday[]): string {
  if (days.length === 1) return weekdayName(days[0] as Weekday);
  if (sameSet(days, weekdaySet)) return "weekday";
  if (sameSet(days, ["SA", "SU"])) return "weekend day";
  if (sameSet(days, [...weekdays])) return "day";
  return days.map(weekdayName).join(" or ");
}

function nthParts({ n, days }: NthDay): Partial<RecurrenceRule> {
  return days.length === 1
    ? { byDay: [{ day: days[0] as Weekday, n }] }
    : { byDay: days.map((day) => ({ day })), bySetPos: [n] };
}

/**
 * Builds a repeat rule in plain controls and writes it as RRULE text: how often, on which days,
 * and when it ends, with a sentence saying what it means and the next three dates.
 */
export function RecurrenceEditor({
  value,
  defaultValue,
  onValueChange,
  start,
  variant = "simple",
  disabled,
  className,
  "aria-label": ariaLabel = "Repeat",
}: RecurrenceEditorProps) {
  const initial = value ?? defaultValue;
  const [state, setState] = useState(() => read(initial, start));
  const received = useRef(initial);
  const emitted = useRef(initial);
  const rule = state.rule;

  // A controlled value that changes from outside is read again.
  useEffect(() => {
    if (value === undefined || value === emitted.current) return;
    received.current = value;
    emitted.current = value;
    setState(read(value, start));
  }, [value, start]);

  const update = (next: RecurrenceRule) => {
    setState({ rule: next });
    let text = writeRRule(next);
    // A rule that ends up the same as the one passed in gives back that exact text.
    try {
      if (received.current && sameRule(parseRRule(received.current), next)) {
        text = received.current;
      }
    } catch {}
    emitted.current = text;
    onValueChange?.(text);
  };

  const styles = recurrenceEditorStyles();
  const interval = rule.interval ?? 1;
  const advanced = variant === "advanced";

  // Monthly choices: the ones that follow from the start date, or what the rule already says.
  const startNth: NthDay = {
    n: start.day + 7 > start.daysInMonth ? -1 : Math.ceil(start.day / 7),
    days: [weekdayOf(start)],
  };
  const ruleNth: NthDay | undefined = rule.byDay?.length
    ? rule.bySetPos?.length
      ? { n: rule.bySetPos[0] as number, days: rule.byDay.map((d) => d.day) }
      : rule.byDay[0]?.n !== undefined
        ? { n: rule.byDay[0].n, days: [rule.byDay[0].day] }
        : undefined
    : undefined;
  const nth = ruleNth ?? startNth;
  const monthDay = rule.byMonthDay?.[0] ?? start.day;
  const monthlyMode = ruleNth ? "nth" : "day";

  const weeklyDays = rule.byDay?.length
    ? rule.byDay.map((d) => d.day)
    : rule.freq === "WEEKLY"
      ? [weekdayOf(start)]
      : [];
  const endMode = rule.count !== undefined ? "count" : rule.until !== undefined ? "until" : "never";
  const freqs = units.includes(rule.freq) ? units : [rule.freq, ...units];

  let next: Temporal.PlainDate[] = [];
  try {
    next = nextOccurrences(rule, start, 3);
  } catch {}
  const nextText = next.length
    ? `Next: ${next.map((date) => formatShortDate(date)).join(", ")}.`
    : "No dates to come.";

  const toggleDay = (day: Weekday, on: boolean) => {
    const days = on ? [...weeklyDays, day] : weeklyDays.filter((d) => d !== day);
    // A weekly rule keeps at least one day.
    if (days.length === 0) return;
    update({
      ...base(rule),
      byDay: weekdays.filter((d) => days.includes(d)).map((d) => ({ day: d })),
    });
  };

  const monthlyBase = () => ({
    ...base(rule),
    ...(rule.byMonth ? { byMonth: rule.byMonth } : {}),
  });

  return (
    // biome-ignore lint/a11y/useSemanticElements: a panel of controls, not a form fieldset
    <div
      role="group"
      aria-label={ariaLabel}
      data-slot="recurrence-editor"
      className={styles.root({ className })}
    >
      <div className={styles.row()}>
        <span className={styles.label()}>Every</span>
        <div className={styles.interval()}>
          <NumberField
            aria-label="Repeat every"
            value={interval}
            min={1}
            max={999}
            disabled={disabled}
            onValueChange={(n) => {
              if (n !== null && n >= 1) update({ ...rule, interval: Math.round(n) });
            }}
          />
        </div>
        <div className={styles.unit()}>
          <Select
            aria-label="Frequency"
            value={rule.freq}
            disabled={disabled}
            onValueChange={(freq) => {
              const f = freq as Frequency;
              const changed = base(rule, f);
              if (f === "WEEKLY") changed.byDay = [{ day: weekdayOf(start) }];
              if (f === "MONTHLY") changed.byMonthDay = [start.day];
              update(changed);
            }}
          >
            {freqs.map((f) => (
              <SelectItem key={f} value={f}>
                {interval === 1 ? unitNames[f] : `${unitNames[f]}s`}
              </SelectItem>
            ))}
          </Select>
        </div>
      </div>

      {rule.freq === "WEEKLY" ? (
        // biome-ignore lint/a11y/useSemanticElements: a set of toggle buttons, not a fieldset
        <div role="group" aria-label="Repeat on" className={styles.days()}>
          {weekdays.map((day) => (
            <Toggle
              key={day}
              variant="outline"
              size="sm"
              aria-label={weekdayName(day)}
              pressed={weeklyDays.includes(day)}
              disabled={disabled}
              onPressedChange={(on) => toggleDay(day, on)}
              className={styles.day()}
            >
              {weekdayName(day).charAt(0)}
            </Toggle>
          ))}
        </div>
      ) : null}

      {rule.freq === "MONTHLY" ? (
        <>
          <RadioGroup
            aria-label="Repeat on"
            value={monthlyMode}
            disabled={disabled}
            onValueChange={(mode) =>
              update(
                mode === "day"
                  ? { ...monthlyBase(), byMonthDay: [monthDay] }
                  : { ...monthlyBase(), ...nthParts(nth) },
              )
            }
          >
            <RadioGroupItem
              value="day"
              label={monthDay > 0 ? `On day ${monthDay}` : `On the ${ordinalWord(monthDay)} day`}
            />
            <RadioGroupItem
              value="nth"
              label={`On the ${ordinalWord(nth.n)} ${daysLabel(nth.days)}`}
            />
          </RadioGroup>
          {advanced && monthlyMode === "day" ? (
            <div className={styles.custom()}>
              <div className={styles.count()}>
                <NumberField
                  aria-label="Day of the month"
                  value={monthDay > 0 ? monthDay : 31}
                  min={1}
                  max={31}
                  disabled={disabled}
                  onValueChange={(n) => {
                    if (n !== null) update({ ...monthlyBase(), byMonthDay: [Math.round(n)] });
                  }}
                />
              </div>
            </div>
          ) : null}
          {advanced && monthlyMode === "nth" ? (
            <div className={styles.custom()}>
              <div className={styles.unit()}>
                <Select
                  aria-label="Which"
                  value={String(nth.n)}
                  disabled={disabled}
                  onValueChange={(n) =>
                    update({ ...monthlyBase(), ...nthParts({ ...nth, n: Number(n) }) })
                  }
                >
                  {[1, 2, 3, 4, -1].map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {ordinalWord(n)}
                    </SelectItem>
                  ))}
                </Select>
              </div>
              <div className={styles.unit()}>
                <Select
                  aria-label="Day"
                  value={nth.days.length === 1 ? (nth.days[0] as string) : daysLabel(nth.days)}
                  disabled={disabled}
                  onValueChange={(day) => {
                    const days: Weekday[] =
                      day === "weekday"
                        ? weekdaySet
                        : day === "day"
                          ? [...weekdays]
                          : [day as Weekday];
                    update({ ...monthlyBase(), ...nthParts({ n: nth.n, days }) });
                  }}
                >
                  {weekdays.map((day) => (
                    <SelectItem key={day} value={day}>
                      {weekdayName(day)}
                    </SelectItem>
                  ))}
                  <SelectItem value="weekday">weekday</SelectItem>
                  <SelectItem value="day">day</SelectItem>
                </Select>
              </div>
            </div>
          ) : null}
        </>
      ) : null}

      {rule.freq === "YEARLY" && !rule.byDay ? (
        advanced ? (
          <div className={styles.row()}>
            <span className={styles.label()}>On</span>
            <div className={styles.count()}>
              <NumberField
                aria-label="Day of the month"
                value={rule.byMonthDay?.[0] ?? start.day}
                min={1}
                max={31}
                disabled={disabled}
                onValueChange={(n) => {
                  if (n !== null) {
                    update({
                      ...base(rule),
                      byMonth: rule.byMonth ?? [start.month],
                      byMonthDay: [Math.round(n)],
                    });
                  }
                }}
              />
            </div>
            <div className={styles.unit()}>
              <Select
                aria-label="Month"
                value={String(rule.byMonth?.[0] ?? start.month)}
                disabled={disabled}
                onValueChange={(m) =>
                  update({
                    ...base(rule),
                    byMonth: [Number(m)],
                    byMonthDay: rule.byMonthDay ?? [start.day],
                  })
                }
              >
                {months.map((name, i) => (
                  <SelectItem key={name} value={String(i + 1)}>
                    {name}
                  </SelectItem>
                ))}
              </Select>
            </div>
          </div>
        ) : (
          <p className={styles.note()}>
            On {rule.byMonthDay?.[0] ?? start.day}{" "}
            {months[(rule.byMonth?.[0] ?? start.month) - 1]?.slice(0, 3)}
          </p>
        )
      ) : null}

      <div className={styles.row()}>
        <span className={styles.label()}>Ends</span>
        <SegmentedControl
          aria-label="Ends"
          size="sm"
          value={endMode}
          disabled={disabled}
          options={[
            { value: "never", label: "Never" },
            { value: "count", label: "After" },
            { value: "until", label: "On date" },
          ]}
          onValueChange={(mode) => {
            const { count: _count, until: _until, ...rest } = rule;
            if (mode === "never") update(rest);
            else if (mode === "count") update({ ...rest, count: rule.count ?? 10 });
            else update({ ...rest, until: rule.until ?? start.add({ months: 3 }) });
          }}
        />
      </div>
      {endMode === "until" && rule.until ? (
        <div className={styles.date()}>
          <DatePicker
            aria-label="End date"
            value={rule.until instanceof Temporal.PlainDate ? rule.until : rule.until.toPlainDate()}
            // The rule can't end before it starts.
            disabled={(date) => Temporal.PlainDate.compare(date, start) < 0}
            onValueChange={(date) => {
              if (date) update({ ...rule, until: date });
            }}
          />
        </div>
      ) : null}
      {endMode === "count" ? (
        <div className={styles.count()}>
          <NumberField
            aria-label="Number of times"
            unit="times"
            value={rule.count}
            min={1}
            max={999}
            disabled={disabled}
            onValueChange={(n) => {
              if (n !== null && n >= 1) update({ ...rule, count: Math.round(n) });
            }}
          />
        </div>
      ) : null}

      <p data-slot="recurrence-editor-summary" aria-live="polite" className={styles.summary()}>
        <RepeatIcon />
        <span>
          <span data-slot="recurrence-editor-sentence">{describeRRule(rule, { start })}</span>{" "}
          <span data-slot="recurrence-editor-next">{nextText}</span>
        </span>
      </p>
      {state.error ? (
        <p role="alert" className={styles.error()}>
          This rule can't be read ({state.error}) and was replaced by a weekly one.
        </p>
      ) : null}
    </div>
  );
}

function RepeatIcon() {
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
      <path d="M17 2l4 4-4 4" />
      <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
      <path d="M7 22l-4-4 4-4" />
      <path d="M21 13v1a4 4 0 0 1-4 4H3" />
    </svg>
  );
}
