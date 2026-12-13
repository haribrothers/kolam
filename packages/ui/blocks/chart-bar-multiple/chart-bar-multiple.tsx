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
import { upgrades } from "./data";

const count = new Intl.NumberFormat("en-US");

/** Upgrades by quarter, this year's bar beside last year's. */
export function ChartBarMultiple({ className }: { className?: string }) {
  const [table, setTable] = useState(false);
  return (
    <Card className={className}>
      <CardHeader>
        {/* biome-ignore lint/a11y/useHeadingContent: the title text fills the heading */}
        <CardTitle render={<h3 />}>Bar · multiple</CardTitle>
        <CardDescription>Upgrades to a paid plan, this year beside last.</CardDescription>
        <CardAction>
          <ViewMenu name="Bar · multiple" table={table} onToggle={() => setTable(!table)} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <Chart
          type="bar"
          data={upgrades}
          index="quarter"
          series={[
            { key: "y2025", label: "2025", color: 3 },
            { key: "y2026", label: "2026", color: 1 },
          ]}
          legend
          title="Upgrades by quarter"
          description="Upgrades to a paid plan by quarter: 102 in 2025 and 138 in 2026, higher in every quarter"
          formatValue={(value) => count.format(value)}
          barCategoryGap="28%"
          domain={[0, 45]}
          yTicks={[0, 15, 30, 45]}
          view={table ? "table" : "chart"}
          className={table ? undefined : "h-64"}
        />
      </CardContent>
      <CardFooter className="mt-auto flex-col items-start gap-0.5">
        <p className="flex items-center gap-1.5 font-medium">
          Up 35.3% on 2025 <Icon name="arrow-up" size="sm" />
        </p>
        <p className="text-muted-foreground">Q4 is a forecast</p>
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
