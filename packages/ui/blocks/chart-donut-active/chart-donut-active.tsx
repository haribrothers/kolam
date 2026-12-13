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

/** Customers by plan as a donut whose marked segment lifts and shows its share in the centre. */
export function ChartDonutActive({ className }: { className?: string }) {
  const [table, setTable] = useState(false);
  return (
    <Card className={className}>
      <CardHeader>
        {/* biome-ignore lint/a11y/useHeadingContent: the title text fills the heading */}
        <CardTitle render={<h3 />}>Donut · active slice</CardTitle>
        <CardDescription>Hover or focus a slice to lift it and read its value.</CardDescription>
        <CardAction>
          <ViewMenu name="Donut · active slice" table={table} onToggle={() => setTable(!table)} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <DonutChart
          data={customersByPlan}
          title="Customers by plan"
          description="Customers by plan: Free 52%, Pro 31%, Team 12%, Business 5%. Pro is marked."
          formatValue={(value) => `${count.format(value)} customers`}
          lift
          defaultActive="Pro"
          legend="bottom"
          size="lg"
          view={table ? "table" : "chart"}
        />
      </CardContent>
      <CardFooter className="mt-auto flex-col items-start gap-0.5">
        <p className="flex items-center gap-1.5 font-medium">
          398 customers on Pro <Icon name="arrow-up" size="sm" />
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
