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
import { activeUsers } from "./data";

const count = new Intl.NumberFormat("en-US");

/** Weekly active users as an area whose fill fades to the axis. */
export function ChartAreaGradient({ className }: { className?: string }) {
  const [table, setTable] = useState(false);
  return (
    <Card className={className}>
      <CardHeader>
        {/* biome-ignore lint/a11y/useHeadingContent: the title text fills the heading */}
        <CardTitle render={<h3 />}>Area · gradient</CardTitle>
        <CardDescription>Weekly active users, with the fill fading to the axis.</CardDescription>
        <CardAction>
          <ViewMenu name="Area · gradient" table={table} onToggle={() => setTable(!table)} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <Chart
          type="area"
          data={activeUsers}
          index="month"
          series={[{ key: "users", label: "Weekly active users", color: 2 }]}
          title="Weekly active users"
          description="Weekly active users by month, January to June 2026, rising from 3,100 to 5,620"
          formatValue={(value) => count.format(value)}
          formatAxis={(value) => `${value / 1000}k`}
          domain={[0, 6000]}
          yTicks={[0, 2000, 4000, 6000]}
          view={table ? "table" : "chart"}
          className={table ? undefined : "h-56"}
        />
      </CardContent>
      <CardFooter className="mt-auto flex-col items-start gap-0.5">
        <p className="flex items-center gap-1.5 font-medium">
          5,620 a week in June, up 820 <Icon name="arrow-up" size="sm" />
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
