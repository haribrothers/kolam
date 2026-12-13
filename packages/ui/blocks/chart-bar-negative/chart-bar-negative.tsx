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
import { netChange } from "./data";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/** Net MRR change by month; months that lost revenue drop below zero in a second colour. */
export function ChartBarNegative({ className }: { className?: string }) {
  const [table, setTable] = useState(false);
  return (
    <Card className={className}>
      <CardHeader>
        {/* biome-ignore lint/a11y/useHeadingContent: the title text fills the heading */}
        <CardTitle render={<h3 />}>Bar · negative</CardTitle>
        <CardDescription>Net MRR change. Months that lost revenue drop below zero.</CardDescription>
        <CardAction>
          <ViewMenu name="Bar · negative" table={table} onToggle={() => setTable(!table)} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <Chart
          type="bar"
          data={netChange}
          index="month"
          series={[{ key: "net", label: "Net MRR change", color: 2 }]}
          negativeColor={1}
          title="Net MRR change"
          description="Net MRR change by month, January to June 2026: gains in four months, losses of $1,400 in March and $600 in May"
          formatValue={(value) => money.format(value)}
          formatAxis={(value) =>
            value === 0 ? "0" : `${value > 0 ? "+" : "−"}${Math.abs(value) / 1000}k`
          }
          barCategoryGap="24%"
          domain={[-3000, 6000]}
          yTicks={[-3000, 0, 3000, 6000]}
          view={table ? "table" : "chart"}
          className={table ? undefined : "h-60"}
        />
      </CardContent>
      <CardFooter className="mt-auto flex-col items-start gap-0.5">
        <p className="flex items-center gap-1.5 font-medium">
          +$13.3k net over six months <Icon name="arrow-up" size="sm" />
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
