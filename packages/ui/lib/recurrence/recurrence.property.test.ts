// @vitest-environment node
import fc from "fast-check";
import { Temporal } from "temporal-polyfill";
import { describe, expect, it } from "vitest";
import {
  type DateLike,
  type Frequency,
  nextOccurrences,
  parseRRule,
  type RecurrenceRule,
  type Weekday,
  weekdays,
  writeRRule,
} from "./recurrence";

const frequencies: Frequency[] = [
  "YEARLY",
  "MONTHLY",
  "WEEKLY",
  "DAILY",
  "HOURLY",
  "MINUTELY",
  "SECONDLY",
];

const weekday = fc.constantFrom(...(weekdays as Weekday[]));
const signed = (max: number) => fc.integer({ min: 1, max }).chain((n) => fc.constantFrom(n, -n));
const list = <T>(item: fc.Arbitrary<T>) =>
  fc.option(fc.array(item, { minLength: 1, maxLength: 4 }), { nil: undefined });

const plainDate = fc
  .record({
    year: fc.integer({ min: 1970, max: 2100 }),
    month: fc.integer({ min: 1, max: 12 }),
    day: fc.integer({ min: 1, max: 28 }),
  })
  .map((fields) => Temporal.PlainDate.from(fields));
const plainTime = fc
  .record({
    hour: fc.integer({ min: 0, max: 23 }),
    minute: fc.integer({ min: 0, max: 59 }),
    second: fc.integer({ min: 0, max: 59 }),
  })
  .map((fields) => Temporal.PlainTime.from(fields));
const until: fc.Arbitrary<DateLike> = fc.oneof(
  plainDate,
  fc.tuple(plainDate, plainTime).map(([d, t]) => d.toPlainDateTime(t)),
  fc.tuple(plainDate, plainTime).map(([d, t]) => d.toPlainDateTime(t).toZonedDateTime("UTC")),
);

/** Any rule the writer can write: every part, in any combination RFC 5545 allows. */
const anyRule: fc.Arbitrary<RecurrenceRule> = fc
  .record({
    freq: fc.constantFrom(...frequencies),
    interval: fc.option(fc.integer({ min: 2, max: 400 }), { nil: undefined }),
    end: fc.oneof(
      fc.constant({}),
      fc.integer({ min: 1, max: 1000 }).map((count) => ({ count })),
      until.map((value) => ({ until: value })),
    ),
    bySecond: list(fc.integer({ min: 0, max: 59 })),
    byMinute: list(fc.integer({ min: 0, max: 59 })),
    byHour: list(fc.integer({ min: 0, max: 23 })),
    byDay: list(
      fc.record(
        { day: weekday, n: fc.option(signed(53), { nil: undefined }) },
        {
          requiredKeys: ["day"],
        },
      ),
    ),
    byMonthDay: list(signed(31)),
    byYearDay: list(signed(366)),
    byWeekNo: list(signed(53)),
    byMonth: list(fc.integer({ min: 1, max: 12 })),
    bySetPos: list(signed(366)),
    wkst: fc.option(weekday, { nil: undefined }),
  })
  .map(({ end, ...parts }) => {
    const rule: Record<string, unknown> = { ...end };
    for (const [key, value] of Object.entries(parts)) {
      if (value === undefined) continue;
      if (key === "byDay") {
        rule[key] = (value as { day: Weekday; n?: number }[]).map(({ day, n }) =>
          n === undefined ? { day } : { day, n },
        );
      } else rule[key] = value;
    }
    const hasBy = Object.keys(rule).some((key) => key.startsWith("by") && key !== "bySetPos");
    if (!hasBy) delete rule.bySetPos;
    return rule as unknown as RecurrenceRule;
  });

/** Compares two rules, using Temporal's own equality for UNTIL. */
function expectSameRule(actual: RecurrenceRule, expected: RecurrenceRule) {
  const { until: a, ...restA } = actual;
  const { until: b, ...restB } = expected;
  expect(restA).toEqual(restB);
  expect(a === undefined).toBe(b === undefined);
  if (a && b) {
    expect(a.constructor).toBe(b.constructor);
    expect(String(a)).toBe(String(b));
  }
}

// Many generated cases per test: allow for a busy machine.
describe("US-CMP-34 recurrence round trips (property)", { timeout: 60_000 }, () => {
  it("parseRRule(writeRRule(rule)) gives the rule back", () => {
    fc.assert(
      fc.property(anyRule, (rule) => {
        expectSameRule(parseRRule(writeRRule(rule)), rule);
      }),
      { numRuns: 500 },
    );
  });

  it("writeRRule(parseRRule(text)) gives the same text for text it wrote", () => {
    fc.assert(
      fc.property(anyRule, (rule) => {
        const text = writeRRule(rule);
        expect(writeRRule(parseRRule(text))).toBe(text);
        expect(writeRRule(parseRRule(`RRULE:${text.toLowerCase()}`))).toBe(text);
      }),
      { numRuns: 300 },
    );
  });
});

/** Rules over days that always produce dates, with the parts the editor writes. */
const dayRule: fc.Arbitrary<RecurrenceRule> = fc
  .record({
    freq: fc.constantFrom<Frequency>("DAILY", "WEEKLY", "MONTHLY", "YEARLY"),
    interval: fc.option(fc.integer({ min: 2, max: 6 }), { nil: undefined }),
    byDay: list(weekday),
    byMonthDay: list(fc.integer({ min: 1, max: 28 })),
    byMonth: list(fc.integer({ min: 1, max: 12 })),
  })
  .map(({ byDay, ...rule }) => {
    const out: Record<string, unknown> = { freq: rule.freq };
    if (rule.interval) out.interval = rule.interval;
    if (byDay) out.byDay = byDay.map((day) => ({ day }));
    if (rule.byMonthDay && rule.freq !== "WEEKLY") out.byMonthDay = rule.byMonthDay;
    if (rule.byMonth) out.byMonth = rule.byMonth;
    return out as unknown as RecurrenceRule;
  });

const compare = Temporal.PlainDate.compare;

describe("US-CMP-34 occurrences (property)", { timeout: 60_000 }, () => {
  it("come in order, from the start, and each one matches the rule", () => {
    fc.assert(
      fc.property(dayRule, plainDate, (rule, start) => {
        const dates = nextOccurrences(rule, start, 12);
        dates.forEach((date, i) => {
          expect(compare(date, start)).toBeGreaterThanOrEqual(0);
          if (i > 0) expect(compare(date, dates[i - 1] as Temporal.PlainDate)).toBe(1);
          if (rule.byMonth) expect(rule.byMonth).toContain(date.month);
          if (rule.byMonthDay) expect(rule.byMonthDay).toContain(date.day);
          if (rule.byDay) {
            expect(rule.byDay.map((d) => d.day)).toContain(weekdays[date.dayOfWeek - 1]);
          }
        });
      }),
      { numRuns: 150 },
    );
  });

  it("COUNT=n gives the first n occurrences of the endless rule", () => {
    fc.assert(
      fc.property(dayRule, plainDate, fc.integer({ min: 1, max: 8 }), (rule, start, count) => {
        const endless = nextOccurrences(rule, start, count + 3);
        const counted = nextOccurrences({ ...rule, count }, start, count + 3);
        expect(counted.map(String)).toEqual(endless.slice(0, count).map(String));
      }),
      { numRuns: 120 },
    );
  });

  it("UNTIL keeps the occurrences on or before it, and stops there", () => {
    fc.assert(
      fc.property(dayRule, plainDate, fc.integer({ min: 0, max: 400 }), (rule, start, days) => {
        const last = start.add({ days });
        const endless = nextOccurrences(rule, start, 15);
        const bounded = nextOccurrences({ ...rule, until: last }, start, 15);
        expect(bounded.map(String)).toEqual(
          endless.filter((date) => compare(date, last) <= 0).map(String),
        );
      }),
      { numRuns: 120 },
    );
  });
});
