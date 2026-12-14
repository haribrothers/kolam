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
import { DonutChart } from "../../src/chart";
import { DropdownMenu, DropdownMenuItem } from "../../src/dropdown-menu";
import { Icon } from "../../src/icon";
import { customersByPlan } from "./data";

const count = new Intl.NumberFormat("en-US");

/** Customers by plan as a donut, named in a legend under it. */
export function ChartDonutDefault({ className }: { className?: string }) {
  const [table, setTable] = useState(false);
  return (
    <Card className={className}>
      <CardHeader>
        {/* biome-ignore lint/a11y/useHeadingContent: the title text fills the heading */}
        <CardTitle render={<h3 />}>Donut</CardTitle>
        <CardDescription>Customers by plan.</CardDescription>
        <CardAction>
          <ViewMenu name="Donut" table={table} onToggle={() => setTable(!table)} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <DonutChart
          data={customersByPlan}
          title="Customers by plan"
          description="Customers by plan: Free 52%, Pro 31%, Team 12%, Business 5%"
          formatValue={(value) => `${count.format(value)} customers`}
          legend="bottom"
          size="lg"
          view={table ? "table" : "chart"}
        />
      </CardContent>
      <CardFooter className="mt-auto flex-col items-start gap-0.5">
        <p className="flex items-center gap-1.5 font-medium">
          Pro share up 3 points <Icon name="arrow-up" size="sm" />
        </p>
        <p className="text-muted-foreground">1,284 customers</p>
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
