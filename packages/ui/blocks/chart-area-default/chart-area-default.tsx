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
import { mrr } from "./data";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/** Monthly recurring revenue as an area chart, with the latest month marked. */
export function ChartAreaDefault({ className }: { className?: string }) {
  const [table, setTable] = useState(false);
  return (
    <Card className={className}>
      <CardHeader>
        {/* biome-ignore lint/a11y/useHeadingContent: the title text fills the heading */}
        <CardTitle render={<h3 />}>Area</CardTitle>
        <CardDescription>Monthly recurring revenue.</CardDescription>
        <CardAction>
          <ViewMenu name="Area" table={table} onToggle={() => setTable(!table)} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <Chart
          type="area"
          data={mrr}
          index="month"
          series={[{ key: "mrr", label: "MRR" }]}
          title="Monthly recurring revenue"
          description="Monthly recurring revenue, January to June 2026, rising from $38,200 to $52,500"
          formatValue={(value) => money.format(value)}
          formatAxis={(value) => `$${value / 1000}k`}
          domain={[0, 60000]}
          yTicks={[0, 20000, 40000, 60000]}
          highlightLast
          view={table ? "table" : "chart"}
          className={table ? undefined : "h-56"}
        />
      </CardContent>
      <CardFooter className="mt-auto flex-col items-start gap-0.5">
        <p className="flex items-center gap-1.5 font-medium">
          Up 11.0% on May <Icon name="arrow-up" size="sm" />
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
