// Fictional numbers for the overview, one set per range. Replace them with your own.

export type Range = "7d" | "30d" | "90d" | "12m";

export const ranges: readonly Range[] = ["7d", "30d", "90d", "12m"];

export interface RevenuePoint {
  /** The day, such as "2026-11-29", or the month, such as "2026-11". */
  at: string;
  value: number;
  /** The same day or month of the period before. */
  previous: number;
}

export interface Kpi {
  label: string;
  value: number;
  format: "money" | "number" | "percent";
  /** The change from the period before: 6.1 for "+6.1%", -0.3 for "−0.3 pts". */
  delta: number;
  deltaUnit: "%" | "pts";
  /** `down` when a fall is good, such as churn. */
  goodDirection?: "up" | "down";
  /** The sparkline's colour, 1 to 5. */
  color: 1 | 2 | 3 | 4 | 5;
  /** The sparkline's values, oldest first. */
  series: number[];
}

export interface RangeData {
  kpis: Kpi[];
  /** One point per day, or per month for 12 months. */
  revenue: RevenuePoint[];
  /** Revenue by plan, largest first. */
  plans: { name: string; value: number }[];
}

export interface Customer {
  name: string;
  /** The plan and its seats, such as "Pro · 40 seats". */
  plan: string;
  /** Monthly recurring revenue. */
  mrr: number;
  /** How much it changed over the month; 0 for no change. */
  change: number;
}

export interface Activity {
  text: string;
  hoursAgo: number;
  /** The dot's colour, 1 to 5. */
  color: 1 | 2 | 3 | 4 | 5;
}

/** The last 30 days and the 30 before them, up to 29 November 2026. */
const last30 = [
  2457, 2629, 2549, 2369, 1959, 1809, 2679, 2829, 2899, 2979, 2859, 2109, 2039, 3029, 3099, 3189,
  3069, 2979, 2199, 2139, 3239, 3359, 3479, 3389, 3299, 2459, 2359, 3519, 3659, 3581,
];
const before30 = [
  2316, 2478, 2402, 2231, 1846, 1705, 2525, 2666, 2732, 2808, 2695, 1988, 1922, 2855, 2921, 3006,
  2893, 2808, 2073, 2016, 3053, 3166, 3279, 3194, 3109, 2318, 2223, 3317, 3449, 3375,
];
const share = (values: number[], by: number) => values.map((value) => Math.round(value * by));
const last90 = [...share(before30, 0.94), ...before30, ...last30];
const months = [
  58_400, 60_100, 59_300, 62_800, 65_200, 67_900, 69_400, 71_800, 74_600, 77_200, 79_369, 84_210,
];

const lastDay = Date.UTC(2026, 10, 29);
/** A point per day, ending on the last day of the sample. */
const days = (values: number[], previous: number[]): RevenuePoint[] =>
  values.map((value, i) => ({
    at: new Date(lastDay - (values.length - 1 - i) * 86_400_000).toISOString().slice(0, 10),
    value,
    previous: previous[i] ?? 0,
  }));
const monthly = (values: number[], previous: number[]): RevenuePoint[] =>
  values.map((value, i) => ({
    at: new Date(Date.UTC(2025, 11 + i, 1)).toISOString().slice(0, 7),
    value,
    previous: previous[i] ?? 0,
  }));

const total = (points: RevenuePoint[], key: "value" | "previous") =>
  points.reduce((sum, point) => sum + point[key], 0);

/** One range: revenue and its split by plan come from the points, the rest is given. */
function rangeOf(revenue: RevenuePoint[], others: Kpi[]): RangeData {
  const sum = total(revenue, "value");
  const pro = Math.round(sum * 0.58);
  const team = Math.round(sum * 0.34);
  const step = Math.max(1, Math.floor(revenue.length / 10));
  return {
    revenue,
    kpis: [
      {
        label: "Revenue",
        value: sum,
        format: "money",
        delta: Math.round((sum / total(revenue, "previous") - 1) * 1000) / 10,
        deltaUnit: "%",
        color: 1,
        series: revenue.filter((_, i) => i % step === 0).map((point) => point.value),
      },
      ...others,
    ],
    plans: [
      { name: "Pro", value: pro },
      { name: "Team", value: team },
      { name: "Starter", value: sum - pro - team },
    ],
  };
}

function others(
  customers: [value: number, delta: number, series: number[]],
  churn: [value: number, delta: number, series: number[]],
  users: [value: number, delta: number, series: number[]],
): Kpi[] {
  const kpi = ([value, delta, series]: typeof users) => ({ value, delta, series });
  return [
    { label: "New customers", format: "number", deltaUnit: "%", color: 2, ...kpi(customers) },
    {
      label: "Churn",
      format: "percent",
      deltaUnit: "pts",
      goodDirection: "down",
      color: 3,
      ...kpi(churn),
    },
    { label: "Active users", format: "number", deltaUnit: "%", color: 4, ...kpi(users) },
  ];
}

export const sampleData: Record<Range, RangeData> = {
  "7d": rangeOf(
    days(last30.slice(-7), last30.slice(-14, -7)),
    others(
      [81, 9, [8, 11, 9, 13, 12, 14, 14]],
      [0.4, -0.1, [0.6, 0.6, 0.5, 0.5, 0.5, 0.4, 0.4]],
      [11_940, 1.2, [11_700, 11_760, 11_790, 11_850, 11_880, 11_900, 11_940]],
    ),
  ),
  "30d": rangeOf(
    days(last30, before30),
    others(
      [312, 12, [22, 24, 30, 26, 28, 34, 32, 30, 36, 38]],
      [1.8, -0.3, [2.1, 2.05, 2.05, 2, 1.95, 1.95, 1.9, 1.85, 1.85, 1.8]],
      [
        12_480,
        3.4,
        [12_070, 12_110, 12_140, 12_200, 12_230, 12_290, 12_330, 12_390, 12_440, 12_480],
      ],
    ),
  ),
  "90d": rangeOf(
    days(last90, share(last90, 0.91)),
    others(
      [874, 15, [70, 76, 81, 79, 88, 92, 90, 97, 99, 102]],
      [5.2, -0.6, [6, 5.9, 5.8, 5.8, 5.6, 5.5, 5.5, 5.4, 5.3, 5.2]],
      [
        13_150,
        5.8,
        [12_430, 12_500, 12_590, 12_640, 12_750, 12_820, 12_900, 12_980, 13_070, 13_150],
      ],
    ),
  ),
  "12m": rangeOf(
    monthly(months, share(months, 0.82)),
    others(
      [3306, 24, [210, 228, 236, 251, 262, 274, 281, 290, 297, 305, 308, 312]],
      [19.6, 1.4, [17.9, 18.1, 18, 18.4, 18.6, 18.8, 18.9, 19.1, 19.2, 19.4, 19.5, 19.6]],
      [
        14_220,
        18,
        [12_050, 12_230, 12_380, 12_600, 12_810, 13_010, 13_200, 13_420, 13_640, 14_220],
      ],
    ),
  ),
};

/** What the block shows when it gets no `data` of its own. */
export const lumen = {
  title: "Overview",
  data: sampleData,
  customers: [
    { name: "Northwind Labs", plan: "Team · 120 seats", mrr: 11_880, change: 2940 },
    { name: "Mango Mobility", plan: "Pro · 40 seats", mrr: 1960, change: 980 },
    { name: "Tidewater", plan: "Pro · 32 seats", mrr: 1568, change: 0 },
    { name: "Saffron Health", plan: "Pro · 6 seats", mrr: 294, change: 49 },
    { name: "Harbor & Co", plan: "Pro · 4 seats", mrr: 196, change: -49 },
  ] as Customer[],
  customersHref: "/customers",
  activity: [
    { text: "Mango Mobility upgraded to 40 seats", hoursAgo: 2, color: 2 },
    { text: "Invoice KOL-2026-0011 is ready to send", hoursAgo: 5, color: 1 },
    { text: "Harbor & Co removed 1 seat", hoursAgo: 26, color: 5 },
    { text: "18 new trials from the pricing page", hoursAgo: 30, color: 3 },
  ] as Activity[],
};
