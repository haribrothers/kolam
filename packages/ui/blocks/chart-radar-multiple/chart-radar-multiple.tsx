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
import { featureUseByPlan } from "./data";

/** Feature use on Pro and Business as two shapes on one radar grid. */
export function ChartRadarMultiple({ className }: { className?: string }) {
  const [table, setTable] = useState(false);
  return (
    <Card className={className}>
      <CardHeader>
        {/* biome-ignore lint/a11y/useHeadingContent: the title text fills the heading */}
        <CardTitle render={<h3 />}>Radar · multiple</CardTitle>
        <CardDescription>Pro beside Business. Two shapes on one grid.</CardDescription>
        <CardAction>
          <ViewMenu name="Radar · multiple" table={table} onToggle={() => setTable(!table)} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <RadarChart
          data={featureUseByPlan}
          index="area"
          series={[
            { key: "pro", label: "Pro" },
            { key: "business", label: "Business", color: 3 },
          ]}
          title="Feature use, Pro and Business"
          description="Feature use by area on Pro and Business: Business is higher in every area, most of all the API at 72% against 30%"
          formatValue={(value) => `${value}%`}
          max={100}
          view={table ? "table" : "chart"}
        />
      </CardContent>
      <CardFooter className="mt-auto flex-col items-start gap-0.5">
        <p className="flex items-center gap-1.5 font-medium">
          Business uses the API 2.4× more <Icon name="arrow-up" size="sm" />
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
