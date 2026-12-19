import { toCsv } from "../../lib/csv/csv";
import type { Kpi, Range, RangeData } from "./sample-data";

/** What the numbers compare with, such as "vs previous 30 days". */
export const compareLabels: Record<Range, string> = {
  "7d": "vs previous 7 days",
  "30d": "vs previous 30 days",
  "90d": "vs previous 90 days",
  "12m": "vs previous 12 months",
};

/** Reads `?range=`; anything but a known range is undefined. */
export function rangeFromSearch(search: string): Range | undefined {
  const value = new URLSearchParams(search).get("range");
  return value && Object.hasOwn(compareLabels, value) ? (value as Range) : undefined;
}

const usd = { style: "currency", currency: "USD" } as const;
const wholeMoney = new Intl.NumberFormat("en-US", { ...usd, maximumFractionDigits: 0 });
const shortMoney = new Intl.NumberFormat("en-US", {
  ...usd,
  notation: "compact",
  maximumFractionDigits: 1,
});
const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** "$84,210". */
export const money = (value: number) => wholeMoney.format(value);
/** "$84.2k", and "0" for nothing. */
export const compactMoney = (value: number) =>
  value === 0 ? "0" : shortMoney.format(value).toLowerCase();

/** A change with its sign: "+6.1%", "−0.3 pts", "+$2,940", and "0" for none. */
export function signed(value: number, format: (size: number) => string): string {
  if (value === 0) return "0";
  return `${value > 0 ? "+" : "−"}${format(Math.abs(value))}`;
}

export const kpiValue = (kpi: Pick<Kpi, "format">) => (value: number) =>
  kpi.format === "money"
    ? money(value)
    : kpi.format === "percent"
      ? `${value.toFixed(1)}%`
      : whole.format(value);

export const kpiDelta = ({ delta, deltaUnit }: Pick<Kpi, "delta" | "deltaUnit">) =>
  signed(delta, (size) => (deltaUnit === "%" ? `${size}%` : `${size} ${deltaUnit}`));

/** "2h" within a day, "1d" after it. */
export const shortAgo = (hours: number) =>
  hours < 24 ? `${Math.max(1, Math.round(hours))}h` : `${Math.floor(hours / 24)}d`;

/** The same in words, for screen readers: "2 hours ago". */
export function longAgo(hours: number): string {
  const days = hours >= 24;
  const count = days ? Math.floor(hours / 24) : Math.max(1, Math.round(hours));
  return `${count} ${days ? "day" : "hour"}${count === 1 ? "" : "s"} ago`;
}

const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });
const monthYear = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const isMonth = (at: string) => at.length === "2026-11".length;
// A day is the same day for everyone, so it is read and written in one time zone.
const dateOf = (at: string) => Date.parse(isMonth(at) ? `${at}-01` : at);

/** A point on the axis: "Nov 29", or "Nov" for a month. */
export const pointLabel = (at: string | number) =>
  (isMonth(String(at)) ? month : day).format(dateOf(String(at)));

/** A point in the tooltip: "Nov 29", or "Nov 2026" for a month. */
export const pointTitle = (at: string | number) =>
  (isMonth(String(at)) ? monthYear : day).format(dateOf(String(at)));

/**
 * Where the axis has its labels: up to five, evenly spread, with the first and the last point.
 * Twelve months have no even spread with both, so they get every other month up to the last.
 */
export function axisTicks(points: number): number[] {
  if (points === 12) return [1, 3, 5, 7, 9, 11];
  const labels = Math.min(points, points === 7 ? 4 : 5);
  if (labels < 2) return [0];
  return Array.from({ length: labels }, (_, i) => Math.round((i * (points - 1)) / (labels - 1)));
}

const kpiUnits = { money: " (USD)", percent: " (%)", number: "" } as const;

/** The numbers on show as a CSV file: the KPIs, an empty line, then a row per day or month. */
export function overviewCsv(range: Range, data: RangeData): { name: string; csv: string } {
  const kpis = toCsv(data.kpis, [
    { header: "Metric", value: (kpi) => `${kpi.label}${kpiUnits[kpi.format]}` },
    { header: "Value", value: (kpi) => kpi.value },
    { header: "Change", value: (kpi) => kpi.delta },
    { header: "Change unit", value: (kpi) => kpi.deltaUnit },
    { header: "Compared with", value: () => compareLabels[range].replace("vs ", "") },
  ]);
  const rows = toCsv(data.revenue, [
    { header: range === "12m" ? "Month" : "Day", value: (point) => point.at },
    { header: "Revenue (USD)", value: (point) => point.value },
    { header: "Previous period (USD)", value: (point) => point.previous },
  ]);
  // Only the start of a file carries the byte order mark.
  return { name: `overview-${range}.csv`, csv: `${kpis}\r\n${rows.slice(1)}` };
}
