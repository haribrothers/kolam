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
import { tickets } from "./data";

const count = new Intl.NumberFormat("en-US");

/** Support tickets by weekday, each value written on its bar. */
export function ChartBarLabel({ className }: { className?: string }) {
  const [table, setTable] = useState(false);
  return (
    <Card className={className}>
      <CardHeader>
        {/* biome-ignore lint/a11y/useHeadingContent: the title text fills the heading */}
        <CardTitle render={<h3 />}>Bar · labelled</CardTitle>
        <CardDescription>Support tickets by weekday, with values on the bars.</CardDescription>
        <CardAction>
          <ViewMenu name="Bar · labelled" table={table} onToggle={() => setTable(!table)} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <Chart
          type="bar"
          data={tickets}
          index="day"
          series={[{ key: "tickets", label: "Tickets", color: 2 }]}
          valueLabels
          yAxis={false}
          title="Support tickets by weekday"
          description="Support tickets by weekday, highest 58 on Tuesday, lowest 9 on Sunday"
          formatValue={(value) => count.format(value)}
          barCategoryGap="20%"
          domain={[0, 70]}
          view={table ? "table" : "chart"}
          className={table ? undefined : "h-60"}
        />
      </CardContent>
      <CardFooter className="mt-auto flex-col items-start gap-0.5">
        <p className="flex items-center gap-1.5 font-medium">
          Tuesday is the busiest day <Icon name="arrow-up" size="sm" />
        </p>
        <p className="text-muted-foreground">Last 4 weeks, averaged</p>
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
