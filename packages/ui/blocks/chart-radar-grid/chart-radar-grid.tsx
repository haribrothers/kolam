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
import { RadarChart } from "../../src/chart";
import { DropdownMenu, DropdownMenuItem } from "../../src/dropdown-menu";
import { Icon } from "../../src/icon";
import { SegmentedControl } from "../../src/segmented-control";
import { featureUse, type Grid, grids } from "./data";

/** One radar on a grid you pick: polygon, circle, dots or none, with a dot on each value. */
export function ChartRadarGrid({ className }: { className?: string }) {
  const [grid, setGrid] = useState<Grid>("circle");
  const [table, setTable] = useState(false);
  return (
    <Card className={className}>
      <CardHeader>
        {/* biome-ignore lint/a11y/useHeadingContent: the title text fills the heading */}
        <CardTitle render={<h3 />}>Radar · grid styles</CardTitle>
        <CardDescription>The same chart on a circle grid, with dots on each value.</CardDescription>
        <CardAction>
          <ViewMenu name="Radar · grid styles" table={table} onToggle={() => setTable(!table)} />
        </CardAction>
      </CardHeader>
      <CardContent className="items-center">
        <RadarChart
          data={featureUse}
          index="area"
          series={[{ key: "workspaces", label: "Workspaces", color: 2 }]}
          gridType={grid}
          dots
          max={100}
          title="Feature use on Team"
          description="Feature use by area on Team, as a share of workspaces: Dashboards 70%, Reports 58%, API 66%, Exports 40%, Alerts 52%, Integrations 61%"
          formatValue={(value) => `${value}%`}
          view={table ? "table" : "chart"}
        />
        {table ? null : (
          <SegmentedControl
            aria-label="Grid"
            size="sm"
            options={grids.map((option) => ({ value: option.value, label: option.label }))}
            value={grid}
            onValueChange={(value) => setGrid(value as Grid)}
          />
        )}
      </CardContent>
      <CardFooter className="mt-auto flex-col items-start gap-0.5">
        <p className="flex items-center gap-1.5 font-medium">
          Grid: polygon, circle, dots or none <Icon name="arrow-up" size="sm" />
        </p>
        <p className="text-muted-foreground">A prop, gridType</p>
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
