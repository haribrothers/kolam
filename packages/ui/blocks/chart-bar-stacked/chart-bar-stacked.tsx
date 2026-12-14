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
import { signupsByPlan } from "./data";

const count = new Intl.NumberFormat("en-US");

/** Sign-ups by plan as stacked bars, rounded at the top of each stack. */
export function ChartBarStacked({ className }: { className?: string }) {
  const [table, setTable] = useState(false);
  return (
    <Card className={className}>
      <CardHeader>
        {/* biome-ignore lint/a11y/useHeadingContent: the title text fills the heading */}
        <CardTitle render={<h3 />}>Bar · stacked</CardTitle>
        <CardDescription>Sign-ups by plan, stacked.</CardDescription>
        <CardAction>
          <ViewMenu name="Bar · stacked" table={table} onToggle={() => setTable(!table)} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <Chart
          type="bar"
          data={signupsByPlan}
          index="month"
          series={[
            { key: "free", label: "Free" },
            { key: "pro", label: "Pro" },
            { key: "team", label: "Team" },
          ]}
          stacked
          legend
          title="Sign-ups by plan"
          description="Sign-ups by plan per month, January to June 2026, the total rising from 412 to 688"
          formatValue={(value) => count.format(value)}
          barCategoryGap="24%"
          domain={[0, 800]}
          yTicks={[0, 200, 400, 600, 800]}
          view={table ? "table" : "chart"}
          className={table ? undefined : "h-64"}
        />
      </CardContent>
      <CardFooter className="mt-auto flex-col items-start gap-0.5">
        <p className="flex items-center gap-1.5 font-medium">
          Team sign-ups up 21.6% <Icon name="arrow-up" size="sm" />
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
