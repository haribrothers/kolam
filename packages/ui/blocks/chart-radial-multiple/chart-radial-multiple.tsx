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
import { RadialChart } from "../../src/chart";
import { DropdownMenu, DropdownMenuItem } from "../../src/dropdown-menu";
import { Icon } from "../../src/icon";
import { goals } from "./data";

/** Three goals as one ring each, outermost first, with a legend. */
export function ChartRadialMultiple({ className }: { className?: string }) {
  const [table, setTable] = useState(false);
  return (
    <Card className={className}>
      <CardHeader>
        {/* biome-ignore lint/a11y/useHeadingContent: the title text fills the heading */}
        <CardTitle render={<h3 />}>Radial · multiple rings</CardTitle>
        <CardDescription>Three goals, one ring each, read against the legend.</CardDescription>
        <CardAction>
          <ViewMenu
            name="Radial · multiple rings"
            table={table}
            onToggle={() => setTable(!table)}
          />
        </CardAction>
      </CardHeader>
      <CardContent>
        <RadialChart
          data={goals}
          title="Q2 goals"
          description="Progress toward Q2 goals: Activation 86%, Retention 64%, Expansion 41%"
          formatValue={(value) => `${value}%`}
          view={table ? "table" : "chart"}
        />
      </CardContent>
      <CardFooter className="mt-auto flex-col items-start gap-0.5">
        <p className="flex items-center gap-1.5 font-medium">
          Expansion is behind plan <Icon name="arrow-down" size="sm" />
        </p>
        <p className="text-muted-foreground">Q2 2026 goals</p>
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
