// Fictional numbers for the charts block, one set per date range. Replace them with your own.

export type Range = "7d" | "30d" | "12m";

export interface Point {
  /** The x-axis value: a month, a day or a weekday. */
  at: string;
  /** How the point is named in the headline and when announced, such as "Aug 2026". */
  label: string;
  /** The long name read by screen readers, such as "August 2026". */
  spoken: string;
  value: number;
}

export interface Kpi {
  label: string;
  value: number;
  format: "number" | "percent";
  delta: number;
  deltaText: string;
  goodDirection: "up" | "down";
  color: 2 | 3 | 5;
  series: number[];
}

export interface RangeData {
  revenue: Point[];
  revenueDelta: number;
  revenueCompare: string;
  /** Daily active users: always 14 bars. */
  activeUsers: number[];
  activeUsersNow: number;
  activeUsersChange: string;
  /** Bars from this index on are solid: the last bar, or the last 7 days for 7d. */
  solidFrom: number;
  kpis: Kpi[];
  planMix: { name: string; value: number }[];
  traffic: { name: string; value: number }[];
}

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
const monthly = [
  18200, 21400, 20300, 24800, 26900, 25700, 31200, 38200, 36900, 42100, 47300, 52480,
];
const days30 = [
  1420, 1510, 1480, 1560, 1610, 1590, 1530, 1640, 1700, 1660, 1720, 1690, 1750, 1810, 1780, 1740,
  1820, 1860, 1830, 1900, 1880, 1950, 1920, 1990, 2010, 1970, 2060, 2040, 2100, 2160,
];
const days7 = [1880, 1950, 1920, 1990, 2010, 2060, 2160];
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const weekdayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** The 30 days up to 11 December 2026, as "Nov 12" … "Dec 11". */
const last30 = Array.from({ length: 30 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 10, 12 + i));
  const month = date.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
  const long = date.toLocaleString("en-US", { month: "long", timeZone: "UTC" });
  return { short: `${month} ${date.getUTCDate()}`, long: `${long} ${date.getUTCDate()}, 2026` };
});

const planMix = [
  { name: "Free", value: 668 },
  { name: "Pro", value: 398 },
  { name: "Team", value: 154 },
  { name: "Business", value: 64 },
];

const users = [6210, 6480, 6390, 7020, 6870, 7350, 7480, 7190, 7720, 7860, 7540, 8010, 8120, 8412];

export const sampleData: Record<Range, RangeData> = {
  "12m": {
    revenue: monthly.map((value, i) => ({
      at: (monthNames[i] as string).slice(0, 3),
      label: `${(monthNames[i] as string).slice(0, 3)} 2026`,
      spoken: `${monthNames[i]} 2026`,
      value,
    })),
    revenueDelta: 11.2,
    revenueCompare: "vs last year",
    activeUsers: users,
    activeUsersNow: 8412,
    activeUsersChange: "+312 this week",
    solidFrom: 13,
    kpis: [
      kpi("New sign-ups", 1920, "number", 8.4, "+8.4%", "up", 2, [8, 9, 8, 10, 11, 10, 12, 13]),
      kpi("Conversion", 4.6, "percent", 0.4, "+0.4 pts", "up", 3, [3, 3.4, 3.2, 3.9, 4, 4.3, 4.6]),
      kpi("Churn", 2.1, "percent", 0.3, "+0.3 pts", "down", 5, [1.6, 1.8, 1.5, 1.9, 1.7, 2.1]),
    ],
    planMix,
    traffic: [
      { name: "Organic search", value: 48 },
      { name: "Direct", value: 27 },
      { name: "Referral", value: 16 },
      { name: "Social", value: 9 },
    ],
  },
  "30d": {
    revenue: days30.map((value, i) => ({
      at: (last30[i] as { short: string }).short,
      label: (last30[i] as { short: string }).short,
      spoken: (last30[i] as { long: string }).long,
      value,
    })),
    revenueDelta: 6.4,
    revenueCompare: "vs previous 30 days",
    activeUsers: users.map((value, i) => value - (13 - i) * 40),
    activeUsersNow: 8412,
    activeUsersChange: "+312 this week",
    solidFrom: 13,
    kpis: [
      kpi("New sign-ups", 1610, "number", 5.1, "+5.1%", "up", 2, [5, 6, 5, 7, 6, 8, 9]),
      kpi("Conversion", 4.4, "percent", 0.2, "+0.2 pts", "up", 3, [4, 4.1, 4.2, 4.1, 4.4]),
      kpi("Churn", 2.3, "percent", -0.1, "-0.1 pts", "down", 5, [2.5, 2.4, 2.4, 2.3, 2.3]),
    ],
    planMix,
    traffic: [
      { name: "Organic search", value: 45 },
      { name: "Direct", value: 29 },
      { name: "Referral", value: 17 },
      { name: "Social", value: 9 },
    ],
  },
  "7d": {
    revenue: days7.map((value, i) => ({
      at: weekdays[i] as string,
      label: weekdays[i] as string,
      spoken: weekdayNames[i] as string,
      value,
    })),
    revenueDelta: 3.1,
    revenueCompare: "vs previous 7 days",
    activeUsers: users.map((value, i) => value - (13 - i) * 25),
    activeUsersNow: 8412,
    activeUsersChange: "+312 this week",
    solidFrom: 7,
    kpis: [
      kpi("New sign-ups", 412, "number", 2.3, "+2.3%", "up", 2, [52, 60, 55, 61, 58, 63, 63]),
      kpi("Conversion", 4.8, "percent", 0.6, "+0.6 pts", "up", 3, [4.3, 4.5, 4.4, 4.7, 4.8]),
      kpi("Churn", 2, "percent", -0.2, "-0.2 pts", "down", 5, [2.3, 2.2, 2.1, 2.1, 2]),
    ],
    planMix,
    traffic: [
      { name: "Organic search", value: 51 },
      { name: "Direct", value: 24 },
      { name: "Referral", value: 15 },
      { name: "Social", value: 10 },
    ],
  },
};

function kpi(
  label: string,
  value: number,
  format: Kpi["format"],
  delta: number,
  deltaText: string,
  goodDirection: Kpi["goodDirection"],
  color: Kpi["color"],
  series: number[],
): Kpi {
  return { label, value, format, delta, deltaText, goodDirection, color, series };
}
