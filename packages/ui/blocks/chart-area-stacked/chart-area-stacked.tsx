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
import { newAndExpansion } from "./data";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/** New and expansion MRR as stacked areas that add up to the month's total. */
export function ChartAreaStacked({ className }: { className?: string }) {
  const [table, setTable] = useState(false);
  return (
    <Card className={className}>
      <CardHeader>
        {/* biome-ignore lint/a11y/useHeadingContent: the title text fills the heading */}
        <CardTitle render={<h3 />}>Area · stacked</CardTitle>
        <CardDescription>New and expansion MRR, stacked to the total.</CardDescription>
        <CardAction>
          <ViewMenu name="Area · stacked" table={table} onToggle={() => setTable(!table)} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <Chart
          type="area"
          data={newAndExpansion}
          index="month"
          series={[
            { key: "new", label: "New", color: 1 },
            { key: "expansion", label: "Expansion", color: 3 },
          ]}
          stacked
          legend
          title="New and expansion MRR"
          description="New and expansion MRR stacked by month, January to June 2026, the total rising from $8,300 to $13,920"
          formatValue={(value) => money.format(value)}
          formatAxis={(value) => `$${value / 1000}k`}
          domain={[0, 15000]}
          yTicks={[0, 5000, 10000, 15000]}
          view={table ? "table" : "chart"}
          className={table ? undefined : "h-64"}
        />
      </CardContent>
      <CardFooter className="mt-auto flex-col items-start gap-0.5">
        <p className="flex items-center gap-1.5 font-medium">
          Up 18.0% on May <Icon name="arrow-up" size="sm" />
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
