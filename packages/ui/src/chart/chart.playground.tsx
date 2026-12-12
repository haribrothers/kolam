"use client";

import { Chart, type ChartProps } from ".";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const visits = [12, 14, 13, 17, 19, 18, 22, 24, 23, 27, 29, 31];
const data = months.map((month, i) => ({ month, visits: (visits[i] as number) * 1000 }));
const compact = new Intl.NumberFormat("en-US", { notation: "compact" });

/** The default example's own values, which the playground starts from. */
export const defaults = {
  title: "Visits",
  description: "Visits by month, rising from 12 to 31 thousand",
};

/** One Chart with exactly the props the docs preview sets. */
export function ChartPlayground(props: Partial<ChartProps>) {
  return (
    <div className="flex w-full max-w-2xl flex-col">
      <Chart
        data={data}
        index="month"
        series={[{ key: "visits", label: "Visits" }]}
        title="Visits"
        description="Visits by month, rising from 12 to 31 thousand"
        formatValue={(value) => value.toLocaleString("en-US")}
        formatAxis={(value) => compact.format(value)}
        ticks="alternate"
        className="h-56"
        {...props}
      />
    </div>
  );
}
