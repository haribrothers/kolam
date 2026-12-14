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
import { seatsByTeamSize } from "./data";

const count = new Intl.NumberFormat("en-US");

/** Seats by team size as a full pie. */
export function ChartPieDefault({ className }: { className?: string }) {
  const [table, setTable] = useState(false);
  return (
    <Card className={className}>
      <CardHeader>
        {/* biome-ignore lint/a11y/useHeadingContent: the title text fills the heading */}
        <CardTitle render={<h3 />}>Pie</CardTitle>
        <CardDescription>Seats by team size. A full pie, no hole.</CardDescription>
        <CardAction>
          <ViewMenu name="Pie" table={table} onToggle={() => setTable(!table)} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <DonutChart
          variant="pie"
          data={seatsByTeamSize}
          title="Seats by team size"
          description="Seats by team size: 1 to 5, 38%; 6 to 20, 34%; 21 to 100, 19%; over 100, 9%"
          formatValue={(value) => `${count.format(value)} seats`}
          legend="bottom"
          size="lg"
          view={table ? "table" : "chart"}
        />
      </CardContent>
      <CardFooter className="mt-auto flex-col items-start gap-0.5">
        <p className="flex items-center gap-1.5 font-medium">
          Most teams have under 20 seats <Icon name="arrow-up" size="sm" />
        </p>
        <p className="text-muted-foreground">All paid workspaces</p>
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
