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
import { incidents } from "./data";

/** Open incidents at the end of each month as a step line. */
export function ChartLineStep({ className }: { className?: string }) {
  const [table, setTable] = useState(false);
  return (
    <Card className={className}>
      <CardHeader>
        {/* biome-ignore lint/a11y/useHeadingContent: the title text fills the heading */}
        <CardTitle render={<h3 />}>Line · step</CardTitle>
        <CardDescription>Open incidents at the end of each month.</CardDescription>
        <CardAction>
          <ViewMenu name="Line · step" table={table} onToggle={() => setTable(!table)} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <Chart
          type="line"
          data={incidents}
          index="month"
          series={[{ key: "open", label: "Open incidents", color: 5 }]}
          curve="step"
          title="Open incidents"
          description="Open incidents at the end of each month, January to June 2026, highest 5 in March, lowest 2 in April and May"
          domain={[0, 6]}
          yTicks={[0, 2, 4, 6]}
          view={table ? "table" : "chart"}
          className={table ? undefined : "h-56"}
        />
      </CardContent>
      <CardFooter className="mt-auto flex-col items-start gap-0.5">
        <p className="flex items-center gap-1.5 font-medium">
          Two more than in May <Icon name="arrow-up" size="sm" />
        </p>
        <p className="text-muted-foreground">Status page, June 2026</p>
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
