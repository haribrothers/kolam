// Fictional numbers for the chart. Replace them with your own.

export type Visit = {
  /** The day, as an ISO date. */
  date: string;
  organic: number;
  paid: number;
};

const first = Date.UTC(2026, 2, 15);
const day = 24 * 60 * 60 * 1000;

/** Daily site visitors by source over 90 days, 15 March to 12 June 2026. */
export const visits: Visit[] = Array.from({ length: 90 }, (_, i) => ({
  date: new Date(first + i * day).toISOString().slice(0, 10),
  organic: Math.round(170 + 45 * Math.sin(i / 7) + 1.2 * i + 10 * Math.sin(i * 1.7)),
  paid: Math.round(80 + 20 * Math.sin(i / 5 + 1) + 0.4 * i + 8 * Math.cos(i * 1.3)),
}));

/** The ranges the card offers, with how many of the latest days each shows. */
export const ranges = [
  { value: "90d", label: "Last 3 months", days: 90 },
  { value: "30d", label: "Last 30 days", days: 30 },
  { value: "7d", label: "Last 7 days", days: 7 },
] as const;

export type Range = (typeof ranges)[number]["value"];
