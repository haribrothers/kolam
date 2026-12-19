import { Temporal } from "temporal-polyfill";

// Each place's English names its own time zones, such as IST in India and CET in Europe.
const places = ["en-US", "en-GB", "en-IN", "en-AU", "en-NZ", "en-ZA"];

/** "IST", or "GMT+9" where English has no short name for the zone. */
export function zoneName(instant: Temporal.Instant, timeZone: string): string {
  const names = places.map(
    (place) =>
      new Intl.DateTimeFormat(place, { timeZone, timeZoneName: "short" })
        .formatToParts(instant.epochMilliseconds)
        .find((part) => part.type === "timeZoneName")?.value ?? "",
  );
  return names.find((name) => /^[A-Z]+$/.test(name)) ?? names[0] ?? timeZone;
}

/** "Sunday, 6 Dec, from 1:00 to 2:00 AM IST", in one time zone. */
export function windowText(start: string, end: string, timeZone: string): string {
  const from = Temporal.Instant.from(start);
  const to = Temporal.Instant.from(end);
  const part = (instant: Temporal.Instant, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-US", { ...options, timeZone }).format(instant.epochMilliseconds);
  const day = (instant: Temporal.Instant) =>
    `${part(instant, { weekday: "long" })}, ${part(instant, { day: "numeric" })} ${part(instant, { month: "short" })}`;
  const time = (instant: Temporal.Instant) => {
    const { hour, minute } = instant.toZonedDateTimeISO(timeZone);
    return {
      clock: `${hour % 12 || 12}:${String(minute).padStart(2, "0")}`,
      half: hour < 12 ? "AM" : "PM",
    };
  };
  const [first, last] = [time(from), time(to)];
  const sameDay = day(from) === day(to);
  const starts = sameDay && first.half === last.half ? first.clock : `${first.clock} ${first.half}`;
  const ends = `${sameDay ? "" : `${day(to)}, `}${last.clock} ${last.half}`;
  return `${day(from)}, from ${starts} to ${ends} ${zoneName(from, timeZone)}`;
}

/** What is left until the start, its minutes rounded up, or undefined once it has passed. */
export function timeLeft(start: string, now: number) {
  const left = Temporal.Instant.from(start).epochMilliseconds - now;
  if (left <= 0) return undefined;
  const minutes = Math.ceil(left / 60_000);
  return {
    days: Math.floor(minutes / 1440),
    hours: Math.floor((minutes % 1440) / 60),
    minutes: minutes % 60,
    /** Until the minutes change next, in ms. */
    next: left % 60_000 || 60_000,
  };
}
