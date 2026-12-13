"use client";

import { RadarChart } from ".";

const usage = [
  { area: "Dashboards", pro: 82, business: 90 },
  { area: "Reports", pro: 64, business: 78 },
  { area: "API", pro: 31, business: 74 },
  { area: "Exports", pro: 48, business: 66 },
  { area: "Alerts", pro: 22, business: 41 },
  { area: "Integrations", pro: 57, business: 70 },
];

export function ChartRadarDemo() {
  return (
    <div className="flex w-full max-w-md flex-col gap-8">
      <RadarChart
        data={usage}
        index="area"
        series={[
          { key: "pro", label: "Pro" },
          { key: "business", label: "Business" },
        ]}
        title="Feature use by plan"
        description="Share of workspaces using each feature: Business leads on every area, most on the API"
        formatValue={(value) => `${value}%`}
        max={100}
        legend
      />
    </div>
  );
}
