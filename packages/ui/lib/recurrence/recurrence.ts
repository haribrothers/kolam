import { Temporal } from "temporal-polyfill";

// Repeat rules in the iCalendar RRULE format (RFC 5545, section 3.3.10): parse and write the text,
// list the dates a rule produces and describe it in a plain English sentence. Dates use Temporal.

export type Frequency =
  | "YEARLY"
  | "MONTHLY"
  | "WEEKLY"
  | "DAILY"
  | "HOURLY"
  | "MINUTELY"
  | "SECONDLY";

export type Weekday = "MO" | "TU" | "WE" | "TH" | "FR" | "SA" | "SU";

/** A day of the week, with an optional position: `{ day: "MO", n: -1 }` is the last Monday. */
export interface WeekdayNum {
  day: Weekday;
  /** 1 to 53 counts from the start of the month or year, -1 to -53 from its end. */
  n?: number;
}

/** A floating date or date-time, or a date-time in a time zone. */
export type DateLike = Temporal.PlainDate | Temporal.PlainDateTime | Temporal.ZonedDateTime;

export interface RecurrenceRule {
  freq: Frequency;
  /** Every how many periods the rule repeats; 1 when left out. */
  interval?: number;
  /** Ends after this many occurrences. A rule has `count` or `until`, never both. */
  count?: number;
  /** Ends on this date or time, inclusive. A time in UTC is a ZonedDateTime in "UTC". */
  until?: DateLike;
  bySecond?: number[];
  byMinute?: number[];
  byHour?: number[];
  byDay?: WeekdayNum[];
  byMonthDay?: number[];
  byYearDay?: number[];
  byWeekNo?: number[];
  byMonth?: number[];
  bySetPos?: number[];
  /** The day weeks start on; Monday when left out. */
  wkst?: Weekday;
}

/** Thrown for RRULE text that doesn't follow RFC 5545, with a message that says what is wrong. */
export class RRuleError extends Error {
  override name = "RRuleError";
}

export const weekdays: readonly Weekday[] = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
const frequencies: readonly Frequency[] = [
  "YEARLY",
  "MONTHLY",
  "WEEKLY",
  "DAILY",
  "HOURLY",
  "MINUTELY",
  "SECONDLY",
];

type ListKey =
  | "bySecond"
  | "byMinute"
  | "byHour"
  | "byMonthDay"
  | "byYearDay"
  | "byWeekNo"
  | "byMonth"
  | "bySetPos";

/** Numeric list parts: name, rule key, smallest and largest absolute value, negatives allowed. */
const numberLists: readonly [string, ListKey, number, number, boolean][] = [
  ["BYMONTH", "byMonth", 1, 12, false],
  ["BYWEEKNO", "byWeekNo", 1, 53, true],
  ["BYYEARDAY", "byYearDay", 1, 366, true],
  ["BYMONTHDAY", "byMonthDay", 1, 31, true],
  ["BYHOUR", "byHour", 0, 23, false],
  ["BYMINUTE", "byMinute", 0, 59, false],
  ["BYSECOND", "bySecond", 0, 60, false],
  ["BYSETPOS", "bySetPos", 1, 366, true],
];

// ---------------------------------------------------------------------------------------------
// Parse and write
// ---------------------------------------------------------------------------------------------

/**
 * Reads RRULE text such as `FREQ=WEEKLY;BYDAY=MO,WE;COUNT=10` (an `RRULE:` prefix is allowed).
 * Throws an RRuleError naming the part that is wrong.
 */
export function parseRRule(text: string): RecurrenceRule {
  const body = text.trim().replace(/^RRULE:/i, "");
  if (body === "") throw new RRuleError("The rule is empty. It needs at least FREQ.");
  const seen = new Set<string>();
  const rule: Partial<RecurrenceRule> = {};
  for (const part of body.split(";")) {
    const at = part.indexOf("=");
    if (at <= 0) throw new RRuleError(`"${part}" isn't a NAME=VALUE pair.`);
    const name = part.slice(0, at).toUpperCase();
    const value = part.slice(at + 1);
    if (seen.has(name)) throw new RRuleError(`${name} appears more than once.`);
    seen.add(name);
    if (value === "") throw new RRuleError(`${name} has no value.`);
    const list = numberLists.find(([key]) => key === name);
    if (list) {
      const [, key, min, max, negative] = list;
      rule[key] = value.split(",").map((item) => toInteger(name, item, min, max, negative));
      continue;
    }
    switch (name) {
      case "FREQ": {
        const freq = value.toUpperCase() as Frequency;
        if (!frequencies.includes(freq)) throw new RRuleError(`FREQ=${value} isn't a frequency.`);
        rule.freq = freq;
        break;
      }
      case "INTERVAL":
        rule.interval = toInteger(name, value, 1, Number.MAX_SAFE_INTEGER, false);
        break;
      case "COUNT":
        rule.count = toInteger(name, value, 1, Number.MAX_SAFE_INTEGER, false);
        break;
      case "UNTIL":
        rule.until = parseUntil(value);
        break;
      case "WKST":
        rule.wkst = toWeekday(name, value);
        break;
      case "BYDAY":
        rule.byDay = value.split(",").map(parseWeekdayNum);
        break;
      default:
        throw new RRuleError(`${name} isn't a part of an RRULE.`);
    }
  }
  if (!rule.freq) throw new RRuleError("FREQ is missing.");
  if (rule.count !== undefined && rule.until !== undefined) {
    throw new RRuleError("A rule can't have both COUNT and UNTIL.");
  }
  if (rule.bySetPos && !hasByPart(rule)) {
    throw new RRuleError("BYSETPOS needs another BY part, such as BYDAY.");
  }
  return rule as RecurrenceRule;
}

/**
 * Writes a rule as RRULE text, in a fixed order: FREQ, INTERVAL, the BY parts, WKST, then COUNT or
 * UNTIL. INTERVAL=1 is left out. `parseRRule(writeRRule(rule))` gives the rule back.
 */
export function writeRRule(rule: RecurrenceRule): string {
  const parts = [`FREQ=${rule.freq}`];
  if (rule.interval !== undefined && rule.interval !== 1) parts.push(`INTERVAL=${rule.interval}`);
  for (const [name, key] of numberLists) {
    if (key === "bySetPos") continue;
    const list = rule[key];
    if (list?.length) parts.push(`${name}=${list.join(",")}`);
    if (key === "byMonthDay" && rule.byDay?.length) {
      parts.push(`BYDAY=${rule.byDay.map(writeWeekdayNum).join(",")}`);
    }
  }
  if (rule.bySetPos?.length) parts.push(`BYSETPOS=${rule.bySetPos.join(",")}`);
  if (rule.wkst) parts.push(`WKST=${rule.wkst}`);
  if (rule.count !== undefined) parts.push(`COUNT=${rule.count}`);
  if (rule.until !== undefined) parts.push(`UNTIL=${writeUntil(rule.until)}`);
  return parts.join(";");
}

/** Whether two rules mean the same thing, part for part. */
export function sameRule(a: RecurrenceRule, b: RecurrenceRule): boolean {
  return writeRRule(normalise(a)) === writeRRule(normalise(b));
}

function normalise(rule: RecurrenceRule): RecurrenceRule {
  const { interval, wkst, ...rest } = rule;
  return {
    ...rest,
    ...(interval && interval !== 1 ? { interval } : {}),
    ...(wkst && wkst !== "MO" ? { wkst } : {}),
  };
}

function hasByPart(rule: Partial<RecurrenceRule>): boolean {
  return Boolean(
    rule.bySecond ||
      rule.byMinute ||
      rule.byHour ||
      rule.byDay ||
      rule.byMonthDay ||
      rule.byYearDay ||
      rule.byWeekNo ||
      rule.byMonth,
  );
}

function toInteger(name: string, text: string, min: number, max: number, negative: boolean) {
  if (!/^[+-]?\d+$/.test(text)) throw new RRuleError(`${name}=${text} isn't a whole number.`);
  const value = Number(text);
  const size = Math.abs(value);
  if ((value < 0 && !negative) || size < min || size > max) {
    const range = negative ? `${min} to ${max} or -${max} to -${min}` : `${min} to ${max}`;
    throw new RRuleError(`${name}=${text} is out of range (${range}).`);
  }
  return value;
}

function toWeekday(name: string, text: string): Weekday {
  const day = text.toUpperCase() as Weekday;
  if (!weekdays.includes(day)) throw new RRuleError(`${name}=${text} isn't a day (MO to SU).`);
  return day;
}

function parseWeekdayNum(text: string): WeekdayNum {
  const match = /^([+-]?\d{1,2})?([A-Za-z]{2})$/.exec(text);
  if (!match) throw new RRuleError(`BYDAY=${text} isn't a day such as MO, 1MO or -1FR.`);
  const day = toWeekday("BYDAY", match[2] as string);
  if (match[1] === undefined) return { day };
  return { day, n: toInteger("BYDAY", match[1], 1, 53, true) };
}

function writeWeekdayNum({ day, n }: WeekdayNum): string {
  return n === undefined ? day : `${n}${day}`;
}

function parseUntil(text: string): DateLike {
  const match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/i.exec(text);
  if (!match) {
    throw new RRuleError(`UNTIL=${text} isn't a date (YYYYMMDD) or a time (YYYYMMDDTHHMMSS).`);
  }
  const [year, month, day, hour, minute, second] = match.slice(1, 7).map(Number) as number[];
  try {
    const date = Temporal.PlainDate.from(
      { year: year as number, month: month as number, day: day as number },
      { overflow: "reject" },
    );
    if (match[4] === undefined) return date;
    const time = Temporal.PlainTime.from(
      { hour: hour as number, minute: minute as number, second: Math.min(second as number, 59) },
      { overflow: "reject" },
    );
    const dateTime = date.toPlainDateTime(time);
    return match[7] ? dateTime.toZonedDateTime("UTC") : dateTime;
  } catch {
    throw new RRuleError(`UNTIL=${text} isn't a real date.`);
  }
}

const pad = (value: number, size = 2) => String(value).padStart(size, "0");

function writeUntil(until: DateLike): string {
  const date = (d: Temporal.PlainDate | Temporal.PlainDateTime) =>
    `${pad(d.year, 4)}${pad(d.month)}${pad(d.day)}`;
  const time = (d: Temporal.PlainDateTime) => `T${pad(d.hour)}${pad(d.minute)}${pad(d.second)}`;
  if (until instanceof Temporal.PlainDate) return date(until);
  if (until instanceof Temporal.PlainDateTime) return `${date(until)}${time(until)}`;
  const utc = until.withTimeZone("UTC").toPlainDateTime();
  return `${date(utc)}${time(utc)}Z`;
}

// ---------------------------------------------------------------------------------------------
// Occurrences
// ---------------------------------------------------------------------------------------------

export interface OccurrenceOptions {
  /** Skips occurrences before this one (inclusive bound). */
  after?: DateLike;
  /** Stops before this one (exclusive bound). */
  before?: DateLike;
}

const dayNumber = (day: Weekday) => weekdays.indexOf(day) + 1;

/**
 * Every occurrence of the rule from `start`, in order, of the same type as `start`. A rule that
 * never matches (such as 30 February) ends quietly. `start` counts only when it matches the rule.
 * Days a month doesn't have are skipped: BYMONTHDAY=30 has no February occurrence.
 */
export function* occurrences<T extends DateLike>(
  rule: RecurrenceRule,
  start: T,
  options: OccurrenceOptions = {},
): Generator<T> {
  const zone = start instanceof Temporal.ZonedDateTime ? start.timeZoneId : undefined;
  const dateOnly = start instanceof Temporal.PlainDate;
  const subDaily = rule.freq === "HOURLY" || rule.freq === "MINUTELY" || rule.freq === "SECONDLY";
  if (dateOnly && subDaily) {
    throw new RRuleError(`FREQ=${rule.freq} needs a start with a time of day.`);
  }
  const from: Temporal.PlainDateTime =
    start instanceof Temporal.PlainDate
      ? start.toPlainDateTime()
      : start instanceof Temporal.PlainDateTime
        ? start
        : (start as Temporal.ZonedDateTime).toPlainDateTime();
  const toOutput = (value: Temporal.PlainDateTime): T =>
    (dateOnly
      ? value.toPlainDate()
      : zone
        ? value.toZonedDateTime(zone, { disambiguation: "compatible" })
        : value) as T;
  const isPast = untilCheck(rule.until, zone, dateOnly);
  const after = options.after ? boundary(options.after, zone) : undefined;
  const before = options.before ? boundary(options.before, zone) : undefined;

  rule = withStartParts(rule, from.toPlainDate());
  const interval = rule.interval ?? 1;
  const wkst = dayNumber(rule.wkst ?? "MO");
  const filter = dayFilter(rule, wkst);
  const times = timeSet(rule, from, dateOnly);
  let emitted = 0;
  // A rule that has produced nothing for 400 years (a full Gregorian cycle) never will.
  let anchorYear = from.year;

  for (let k = 0; ; k++) {
    let candidates: Temporal.PlainDateTime[];
    let periodYear: number;
    if (subDaily) {
      const unit =
        rule.freq === "HOURLY" ? "hours" : rule.freq === "MINUTELY" ? "minutes" : "seconds";
      const amount = k * interval;
      const moment = from.add(
        unit === "hours"
          ? { hours: amount }
          : unit === "minutes"
            ? { minutes: amount }
            : { seconds: amount },
      );
      periodYear = moment.year;
      if (!filter(moment.toPlainDate(), "day")) {
        // Jump to the first period on the next day.
        const nextDay = moment.toPlainDate().add({ days: 1 }).toPlainDateTime();
        const gap = moment.until(nextDay, { largestUnit: unit }).total({ unit });
        k += Math.max(0, Math.ceil(gap / interval) - 1);
        if (periodYear > anchorYear + 400) return;
        continue;
      }
      candidates = subDailyTimes(rule, moment, from).map((time) =>
        moment.toPlainDate().toPlainDateTime(time),
      );
    } else {
      const days = periodDays(rule.freq, from.toPlainDate(), k * interval, wkst, rule);
      periodYear = days[0]?.year ?? from.year;
      const scope = rule.freq === "YEARLY" && !rule.byMonth ? "year" : "month";
      candidates = days
        .filter((day) => filter(day, scope))
        .flatMap((day) => times.map((time) => day.toPlainDateTime(time)));
    }
    if (rule.bySetPos?.length) candidates = setPositions(candidates, rule.bySetPos);
    for (const candidate of candidates) {
      if (Temporal.PlainDateTime.compare(candidate, from) < 0) continue;
      if (isPast(candidate)) return;
      if (before && Temporal.PlainDateTime.compare(candidate, before) >= 0) return;
      emitted++;
      anchorYear = candidate.year;
      if (!after || Temporal.PlainDateTime.compare(candidate, after) >= 0) {
        yield toOutput(candidate);
      }
      if (rule.count !== undefined && emitted >= rule.count) return;
    }
    if (periodYear > anchorYear + 400) return;
  }
}

/**
 * Fills in what the rule leaves to its start: a yearly rule repeats on the start's month and day,
 * a monthly one on its day of the month and a weekly one on its weekday.
 */
function withStartParts(rule: RecurrenceRule, start: Temporal.PlainDate): RecurrenceRule {
  if (rule.byWeekNo || rule.byYearDay || rule.byMonthDay || rule.byDay) return rule;
  switch (rule.freq) {
    case "YEARLY":
      return { ...rule, byMonth: rule.byMonth ?? [start.month], byMonthDay: [start.day] };
    case "MONTHLY":
      return { ...rule, byMonthDay: [start.day] };
    case "WEEKLY":
      return { ...rule, byDay: [{ day: weekdayOf(start) }] };
    default:
      return rule;
  }
}

/** The first `limit` occurrences on or after `after` (or `start`). */
export function nextOccurrences<T extends DateLike>(
  rule: RecurrenceRule,
  start: T,
  limit: number,
  options: OccurrenceOptions = {},
): T[] {
  const out: T[] = [];
  if (limit <= 0) return out;
  for (const occurrence of occurrences(rule, start, options)) {
    out.push(occurrence);
    if (out.length >= limit) break;
  }
  return out;
}

/** A bound as a floating date-time, read in the start's time zone when it has one. */
function boundary(value: DateLike, zone: string | undefined): Temporal.PlainDateTime {
  if (value instanceof Temporal.PlainDate) return value.toPlainDateTime();
  if (value instanceof Temporal.PlainDateTime) return value;
  return value.withTimeZone(zone ?? value.timeZoneId).toPlainDateTime();
}

/** Whether a candidate is past UNTIL. A date UNTIL takes in the whole of that day. */
function untilCheck(
  until: DateLike | undefined,
  zone: string | undefined,
  dateOnly: boolean,
): (candidate: Temporal.PlainDateTime) => boolean {
  if (!until) return () => false;
  if (until instanceof Temporal.PlainDate || dateOnly) {
    const last =
      until instanceof Temporal.PlainDate
        ? until
        : until instanceof Temporal.PlainDateTime
          ? until.toPlainDate()
          : until.toPlainDate();
    return (candidate) => Temporal.PlainDate.compare(candidate.toPlainDate(), last) > 0;
  }
  if (until instanceof Temporal.ZonedDateTime && zone) {
    const instant = until.toInstant();
    return (candidate) =>
      Temporal.Instant.compare(
        candidate.toZonedDateTime(zone, { disambiguation: "compatible" }).toInstant(),
        instant,
      ) > 0;
  }
  // A UTC time against floating times is compared as wall-clock time in UTC.
  const last = boundary(until, zone);
  return (candidate) => Temporal.PlainDateTime.compare(candidate, last) > 0;
}

/** The days of the k-th period from the start: a year, month, week or single day. */
function periodDays(
  freq: Frequency,
  start: Temporal.PlainDate,
  offset: number,
  wkst: number,
  rule: RecurrenceRule,
): Temporal.PlainDate[] {
  switch (freq) {
    case "YEARLY": {
      const year = start.year + offset;
      if (rule.byWeekNo?.length) {
        // A numbered week belongs to the year that holds at least four of its days, so week 1
        // can start in late December and the last week can end in early January.
        const first = Temporal.PlainDate.from({ year, month: 1, day: 1 }).subtract({ days: 7 });
        return daysFrom(first, 380).filter((day) => weekYear(day, wkst).year === year);
      }
      const first = Temporal.PlainDate.from({ year, month: 1, day: 1 });
      return daysFrom(first, first.daysInYear);
    }
    case "MONTHLY": {
      const first = start.with({ day: 1 }).add({ months: offset });
      return daysFrom(first, first.daysInMonth);
    }
    case "WEEKLY": {
      const weekStart = start.subtract({ days: (start.dayOfWeek - wkst + 7) % 7 });
      return daysFrom(weekStart.add({ weeks: offset }), 7);
    }
    default:
      return [start.add({ days: offset })];
  }
}

function daysFrom(first: Temporal.PlainDate, count: number): Temporal.PlainDate[] {
  return Array.from({ length: count }, (_, i) => first.add({ days: i }));
}

/** The week-numbering year and week number of a day, with weeks starting on `wkst`. */
function weekYear(day: Temporal.PlainDate, wkst: number): { year: number; week: number } {
  const weekStart = day.subtract({ days: (day.dayOfWeek - wkst + 7) % 7 });
  const fourth = weekStart.add({ days: 3 });
  return { year: fourth.year, week: Math.floor((fourth.dayOfYear - 1) / 7) + 1 };
}

function weeksInYear(year: number, wkst: number): number {
  const last = Temporal.PlainDate.from({ year, month: 12, day: 31 });
  const info = weekYear(last, wkst);
  return info.year === year ? info.week : weekYear(last.subtract({ days: 7 }), wkst).week;
}

/**
 * Whether a day passes the rule's date parts. `scope` says what a numbered BYDAY counts within:
 * the month, the year, or nothing (a plain weekday, for weekly and shorter periods).
 */
function dayFilter(rule: RecurrenceRule, wkst: number) {
  const ordinalsCount = rule.freq === "MONTHLY" || (rule.freq === "YEARLY" && !rule.byWeekNo);
  return (day: Temporal.PlainDate, scope: "month" | "year" | "day"): boolean => {
    if (rule.byMonth && !rule.byMonth.includes(day.month)) return false;
    if (rule.byWeekNo) {
      const info = weekYear(day, wkst);
      const total = weeksInYear(info.year, wkst);
      if (!rule.byWeekNo.some((n) => n === info.week || total + 1 + n === info.week)) return false;
    }
    if (
      rule.byYearDay &&
      !rule.byYearDay.some((n) => n === day.dayOfYear || day.daysInYear + 1 + n === day.dayOfYear)
    ) {
      return false;
    }
    if (
      rule.byMonthDay &&
      !rule.byMonthDay.some((n) => n === day.day || day.daysInMonth + 1 + n === day.day)
    ) {
      return false;
    }
    if (rule.byDay) {
      const useOrdinals = ordinalsCount && scope !== "day";
      const index = scope === "year" ? day.dayOfYear : day.day;
      const size = scope === "year" ? day.daysInYear : day.daysInMonth;
      const fromStart = Math.floor((index - 1) / 7) + 1;
      const fromEnd = -(Math.floor((size - index) / 7) + 1);
      const matches = rule.byDay.some(
        ({ day: weekday, n }) =>
          dayNumber(weekday) === day.dayOfWeek &&
          (!useOrdinals || n === undefined || n === fromStart || n === fromEnd),
      );
      if (!matches) return false;
    }
    return true;
  };
}

/** The times of day each matching day gets, for daily and longer periods. */
function timeSet(
  rule: RecurrenceRule,
  start: Temporal.PlainDateTime,
  dateOnly: boolean,
): Temporal.PlainTime[] {
  if (dateOnly) return [new Temporal.PlainTime()];
  const hours = sorted(rule.byHour ?? [start.hour]);
  const minutes = sorted(rule.byMinute ?? [start.minute]);
  const seconds = sorted(rule.bySecond ?? [start.second]);
  return hours.flatMap((hour) =>
    minutes.flatMap((minute) =>
      seconds.map((second) => new Temporal.PlainTime(hour, minute, Math.min(second, 59))),
    ),
  );
}

/** The times within one hourly, minutely or secondly period: the BY parts of smaller units expand. */
function subDailyTimes(
  rule: RecurrenceRule,
  moment: Temporal.PlainDateTime,
  start: Temporal.PlainDateTime,
): Temporal.PlainTime[] {
  if (rule.byHour && !rule.byHour.includes(moment.hour)) return [];
  if (rule.freq === "HOURLY") {
    const minutes = sorted(rule.byMinute ?? [start.minute]);
    const seconds = sorted(rule.bySecond ?? [start.second]);
    return minutes.flatMap((minute) =>
      seconds.map((second) => new Temporal.PlainTime(moment.hour, minute, Math.min(second, 59))),
    );
  }
  if (rule.byMinute && !rule.byMinute.includes(moment.minute)) return [];
  if (rule.freq === "MINUTELY") {
    return sorted(rule.bySecond ?? [start.second]).map(
      (second) => new Temporal.PlainTime(moment.hour, moment.minute, Math.min(second, 59)),
    );
  }
  if (rule.bySecond && !rule.bySecond.includes(moment.second)) return [];
  return [moment.toPlainTime()];
}

/** BYSETPOS: keeps the n-th candidates of a period (negative counts from the end). */
function setPositions(
  candidates: Temporal.PlainDateTime[],
  positions: number[],
): Temporal.PlainDateTime[] {
  const picked = new Set<Temporal.PlainDateTime>();
  for (const n of positions) {
    const item = n > 0 ? candidates[n - 1] : candidates[candidates.length + n];
    if (item) picked.add(item);
  }
  return [...picked].sort(Temporal.PlainDateTime.compare);
}

const sorted = (list: number[]) => [...new Set(list)].sort((a, b) => a - b);

// ---------------------------------------------------------------------------------------------
// Plain English
// ---------------------------------------------------------------------------------------------

const dayNames: Record<Weekday, string> = {
  MO: "Monday",
  TU: "Tuesday",
  WE: "Wednesday",
  TH: "Thursday",
  FR: "Friday",
  SA: "Saturday",
  SU: "Sunday",
};

const monthNames = [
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

/** The full name of a day, such as "Monday". */
export function weekdayName(day: Weekday): string {
  return dayNames[day];
}

/** The weekday code of a date: MO for a Monday. */
export function weekdayOf(date: DateLike): Weekday {
  return weekdays[date.dayOfWeek - 1] as Weekday;
}

/** "first", "second", … "fifth", "last", "second-to-last", or "10th" for other positions. */
export function ordinalWord(n: number): string {
  const words = ["first", "second", "third", "fourth", "fifth"];
  if (n > 0) return words[n - 1] ?? ordinalNumber(n);
  if (n === -1) return "last";
  return `${words[-n - 1] ?? ordinalNumber(-n)}-to-last`;
}

/** 1st, 2nd, 3rd, 4th, 11th, 21st, 30th. */
export function ordinalNumber(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
}

/** Formats a date the short way, such as "Mon 30 Nov". */
export function formatShortDate(date: DateLike, locale = "en-GB"): string {
  const plain = date instanceof Temporal.PlainDate ? date : date.toPlainDate();
  return plain.toLocaleString(locale, { weekday: "short", day: "numeric", month: "short" });
}

function formatLongDate(date: DateLike): string {
  const plain = date instanceof Temporal.PlainDate ? date : date.toPlainDate();
  return `${plain.day} ${(monthNames[plain.month - 1] as string).slice(0, 3)} ${plain.year}`;
}

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function joinWords(items: string[], last = "and"): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} ${last} ${items[items.length - 1]}`;
}

const weekdaySet = ["MO", "TU", "WE", "TH", "FR"];
const sameDays = (days: Weekday[], set: string[]) =>
  days.length === set.length && set.every((day) => days.includes(day as Weekday));

/** "weekday", "day", "weekend day" or the day names, for a set of plain weekdays. */
function daysPhrase(days: Weekday[], last = "and"): string {
  if (sameDays(days, weekdaySet)) return "weekday";
  if (sameDays(days, [...weekdays])) return "day";
  if (sameDays(days, ["SA", "SU"]) && last === "or") return "weekend day";
  return joinWords(
    weekdays.filter((day) => days.includes(day)).map((day) => dayNames[day]),
    last,
  );
}

function every(unit: string, interval: number): string {
  return interval === 1 ? `every ${unit}` : `every ${interval} ${unit}s`;
}

/**
 * A plain English sentence for a rule, such as "Every weekday, 10 times." or "Last Monday of
 * every month, no end date." `start` fills in what the rule leaves to its first occurrence.
 */
export function describeRRule(rule: RecurrenceRule, options: { start?: DateLike } = {}): string {
  return `${describeRepeat(rule, options.start)}, ${describeEnd(rule)}.`;
}

/** How the rule ends: "10 times", "once", "until 31 Dec 2026" or "no end date". */
export function describeEnd(rule: RecurrenceRule): string {
  if (rule.count === 1) return "once";
  if (rule.count !== undefined) return `${rule.count} times`;
  if (rule.until !== undefined) return `until ${formatLongDate(rule.until)}`;
  return "no end date";
}

/** How the rule repeats, without its end: "Every 2 weeks on Thursday". */
export function describeRepeat(rule: RecurrenceRule, start?: DateLike): string {
  const interval = rule.interval ?? 1;
  const custom = rule.byWeekNo || rule.byYearDay || rule.byHour || rule.byMinute || rule.bySecond;
  const plainDays = rule.byDay?.filter((d) => d.n === undefined).map((d) => d.day);
  const numbered = rule.byDay?.filter((d) => d.n !== undefined) ?? [];
  const inMonths = rule.byMonth
    ? ` in ${joinWords(sorted(rule.byMonth).map((m) => monthNames[m - 1] as string))}`
    : "";
  let text: string | undefined;
  switch (rule.freq) {
    case "SECONDLY":
    case "MINUTELY":
    case "HOURLY": {
      const unit = rule.freq === "HOURLY" ? "hour" : rule.freq === "MINUTELY" ? "minute" : "second";
      text = every(unit, interval);
      break;
    }
    case "DAILY":
      if (custom || rule.bySetPos || rule.byMonthDay || numbered.length) break;
      if (plainDays?.length) {
        text =
          interval === 1
            ? `every ${daysPhrase(plainDays)}`
            : `${every("day", interval)} on ${plural(daysPhrase(plainDays))}`;
      } else text = every("day", interval);
      text += inMonths;
      break;
    case "WEEKLY": {
      if (custom || rule.bySetPos || rule.byMonthDay || numbered.length) break;
      const days = plainDays?.length ? plainDays : start ? [weekdayOf(start)] : [];
      if (interval === 1) text = days.length ? `every ${daysPhrase(days)}` : "every week";
      else {
        text = every("week", interval);
        if (days.length) text += ` on ${plural(daysPhrase(days))}`;
      }
      text += inMonths;
      break;
    }
    case "MONTHLY": {
      if (custom) break;
      const months = every("month", interval);
      if (rule.bySetPos?.length === 1 && plainDays?.length && !numbered.length) {
        if (rule.byMonthDay) break;
        const n = rule.bySetPos[0] as number;
        text = `${ordinalWord(n)} ${daysPhrase(plainDays, "or")} of ${months}`;
      } else if (rule.bySetPos) {
        break;
      } else if (numbered.length && !plainDays?.length && !rule.byMonthDay) {
        text = `${joinWords(numbered.map((d) => `${ordinalWord(d.n as number)} ${dayNames[d.day]}`))} of ${months}`;
      } else if (rule.byDay) {
        if (numbered.length || rule.byMonthDay) break;
        text = `every ${daysPhrase(plainDays ?? [])}`;
        if (interval > 1) text += ` of ${months}`;
      } else {
        const monthDays = rule.byMonthDay ?? (start ? [start.day] : undefined);
        if (monthDays) {
          const [label, note] = monthDaysPhrase(monthDays);
          text = `${label} of ${months}${note}`;
        } else text = months;
      }
      text += inMonths;
      break;
    }
    case "YEARLY": {
      if (custom || rule.bySetPos) break;
      const years = every("year", interval);
      const months = rule.byMonth ?? (start ? [start.month] : undefined);
      if (numbered.length && !plainDays?.length && !rule.byMonthDay && rule.byMonth) {
        const which = joinWords(
          numbered.map((d) => `${ordinalWord(d.n as number)} ${dayNames[d.day]}`),
        );
        text = `${which} of ${joinWords(sorted(rule.byMonth).map((m) => monthNames[m - 1] as string))}, ${years}`;
      } else if (!rule.byDay && months) {
        const days = rule.byMonthDay ?? (start ? [start.day] : undefined);
        if (!days) {
          text = `${years}${inMonths}`;
          break;
        }
        const dates = sorted(months).flatMap((m) =>
          sorted(days).map((d) =>
            d > 0
              ? `${d} ${(monthNames[m - 1] as string).slice(0, 3)}`
              : `the ${ordinalWord(d)} day of ${monthNames[m - 1]}`,
          ),
        );
        text = `${years} on ${joinWords(dates)}`;
        if (days.includes(29) && months.includes(2) && days.length === 1 && months.length === 1) {
          text += ", skipping years without 29 Feb";
        }
      } else if (!rule.byDay) {
        text = years;
      }
      break;
    }
  }
  if (text === undefined) {
    const unit = { YEARLY: "year", MONTHLY: "month", WEEKLY: "week", DAILY: "day" }[
      rule.freq as "YEARLY"
    ];
    text = `${every(unit ?? "day", interval)} on a custom pattern`;
  }
  return capitalise(text);
}

function plural(phrase: string): string {
  if (phrase === "weekday" || phrase === "day" || phrase === "weekend day") return `${phrase}s`;
  return phrase;
}

/** ["Day 30", ", skipping months without a 30th"], ["Days 1 and 15", ""], ["Last day", ""]. */
function monthDaysPhrase(days: number[]): [string, string] {
  const list = sorted(days);
  const names = list.map((d) => (d > 0 ? String(d) : `${ordinalWord(d)} day`));
  if (list.every((d) => d < 0)) return [capitalise(joinWords(names)), ""];
  const positive = list.filter((d) => d > 0);
  const label = `${list.length === 1 ? "Day" : "Days"} ${joinWords(names)}`;
  if (list.length === 1 && (positive[0] as number) > 28) {
    // Shorter months have no such day, and RFC 5545 skips them rather than moving the date.
    return [label, `, skipping months without a ${ordinalNumber(positive[0] as number)}`];
  }
  if (positive.some((d) => d > 28)) return [label, ", skipping dates a month doesn't have"];
  return [label, ""];
}
