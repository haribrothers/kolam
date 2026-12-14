"use client";

import { Chart, type ChartProps, DonutChart } from ".";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const visits = [12, 14, 13, 17, 19, 18, 22, 24, 23, 27, 29, 31];
const signups = [3, 4, 4, 5, 6, 6, 7, 8, 7, 9, 10, 11];
const data = months.map((month, i) => ({
  month,
  visits: (visits[i] as number) * 1000,
  signups: (signups[i] as number) * 100,
}));

const compact = new Intl.NumberFormat("en-US", { notation: "compact" });

export function ChartDemo(preview: Partial<ChartProps>) {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-8">
      <Chart
        type="area"
        data={data}
        index="month"
        series={[{ key: "visits", label: "Visits" }]}
        title="Visits"
        description="Visits by month, rising from 12 to 31 thousand"
        formatValue={(value) => value.toLocaleString("en-US")}
        formatAxis={(value) => compact.format(value)}
        ticks="alternate"
        highlightLast
        className="h-56"
        {...preview}
      />
      <Chart
        type="bar"
        data={data}
        index="month"
        series={[{ key: "signups", label: "Sign-ups" }]}
        title="Sign-ups"
        description="Sign-ups by month, rising from 300 to 1,100"
        solidFrom={11}
        className="h-48"
      />
      <DonutChart
        title="Plan mix"
        description="Customers by plan: Free 52%, Pro 31%, Team 12%, Business 5%"
        total="1,284"
        totalLabel="customers"
        data={[
          { name: "Free", value: 668 },
          { name: "Pro", value: 398 },
          { name: "Team", value: 154 },
          { name: "Business", value: 64 },
        ]}
      />
    </div>
  );
}
