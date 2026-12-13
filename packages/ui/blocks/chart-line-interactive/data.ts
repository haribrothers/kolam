// Fictional numbers for the chart. Replace them with your own.

export interface ResponseTime {
  /** The day, as an ISO date. */
  date: string;
  /** Median response time, in milliseconds. */
  p50: number;
  /** 95th percentile response time, in milliseconds. */
  p95: number;
  /** What happened that day, if anything. */
  incident?: string;
}

const first = Date.UTC(2026, 4, 14);
const day = 24 * 60 * 60 * 1000;

/** API response times over 30 days, 14 May to 12 June 2026, with a slow spell around 2 June. */
export const responseTimes: ResponseTime[] = Array.from({ length: 30 }, (_, i) => {
  const slow = i >= 18 && i <= 20;
  return {
    date: new Date(first + i * day).toISOString().slice(0, 10),
    p50: Math.round(180 + 14 * Math.sin(i * 1.9) + (slow ? 40 : 0)),
    p95: Math.round(420 + 40 * Math.cos(i * 1.3) + (slow ? 180 : 0)),
    ...(slow ? { incident: "Incident: slow search index" } : {}),
  };
});

/** The measures the header offers. */
export const measures = [
  { key: "p50", label: "p50" },
  { key: "p95", label: "p95" },
] as const;

export type Measure = (typeof measures)[number]["key"];
