"use client";

import { RadialChart } from ".";

export function ChartRadialDemo() {
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-10">
      <RadialChart
        title="Seats used"
        description="180 of 250 seats used, 72%"
        data={[{ name: "Seats", value: 180, max: 250 }]}
        total="72%"
        totalLabel="180 of 250 seats"
      />
      <RadialChart
        variant="half"
        title="Sign-ups by plan"
        description="1,920 sign-ups this month: Free 62%, Pro 28%, Team 10%"
        data={[
          { name: "Free", value: 1190 },
          { name: "Pro", value: 538 },
          { name: "Team", value: 192 },
        ]}
        formatValue={(value) => value.toLocaleString("en-US")}
        total="1,920"
        totalLabel="sign-ups"
      />
    </div>
  );
}
