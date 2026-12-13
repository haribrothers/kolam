"use client";

import { useState } from "react";
import { Button } from "../../src/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../src/card";
import { Chart } from "../../src/chart";
import { DropdownMenu, DropdownMenuItem } from "../../src/dropdown-menu";
import { Icon } from "../../src/icon";
import { mrrByPlan } from "./data";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/** MRR by plan: three lines on one axis. */
export function ChartLineMultiple({ className }: { className?: string }) {
  const [table, setTable] = useState(false);
  return (
    <Card className={className}>
      <CardHeader>
        {/* biome-ignore lint/a11y/useHeadingContent: the title text fills the heading */}
        <CardTitle render={<h3 />}>Line · multiple</CardTitle>
        <CardDescription>MRR by plan. Three series, one axis.</CardDescription>
        <CardAction>
          <ViewMenu name="Line · multiple" table={table} onToggle={() => setTable(!table)} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <Chart
          type="line"
          data={mrrByPlan}
          index="month"
          series={[
            { key: "pro", label: "Pro" },
            { key: "team", label: "Team" },
            { key: "business", label: "Business" },
          ]}
          legend
          title="MRR by plan"
          description="MRR by plan, January to June 2026: Pro from $14,200 to $19,600, Team from $9,100 to $13,800, Business from $12,000 to $15,100"
          formatValue={(value) => money.format(value)}
          formatAxis={(value) => `$${value / 1000}k`}
          domain={[5000, 20000]}
          yTicks={[5000, 10000, 15000, 20000]}
          view={table ? "table" : "chart"}
          className={table ? undefined : "h-64"}
        />
      </CardContent>
      <CardFooter className="mt-auto flex-col items-start gap-0.5">
        <p className="flex items-center gap-1.5 font-medium">
          Team grew fastest, up 52% <Icon name="arrow-up" size="sm" />
        </p>
        <p className="text-muted-foreground">January – June 2026</p>
      </CardFooter>
    </Card>
  );
}

/** The card's "⋯" menu: show the numbers as a table, or back as a chart. */
function ViewMenu({
  name,
  table,
  onToggle,
}: {
  name: string;
  table: boolean;
  onToggle: () => void;
}) {
  // Base UI menus call onClick and Radix menus onSelect; passing both works with either.
  const choose = { onClick: onToggle, onSelect: onToggle };
  return (
    <DropdownMenu
      align="end"
      trigger={
        <Button variant="ghost" size="icon" aria-label={`${name} options`}>
          <Icon name="more-horizontal" />
        </Button>
      }
    >
      <DropdownMenuItem {...choose}>{table ? "Show as chart" : "Show as table"}</DropdownMenuItem>
    </DropdownMenu>
  );
}
