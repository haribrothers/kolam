"use client";

import { useState } from "react";
import { Button } from "../../src/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../src/card";
import { Chart } from "../../src/chart";
import { DropdownMenu, DropdownMenuItem } from "../../src/dropdown-menu";
import { Icon } from "../../src/icon";
import { Select, SelectItem } from "../../src/select";
import { type Range, ranges, visits } from "./data";

const short = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const long = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const count = new Intl.NumberFormat("en-US");
const asDate = (value: string | number) => new Date(`${value}T00:00:00Z`);

/**
 * Site visitors by source, stacked, with a range picker in the header. Hovering or moving along
 * the chart with the arrow keys shows each day's numbers.
 */
export function ChartAreaInteractive({ className }: { className?: string }) {
  const [range, setRange] = useState<Range>("90d");
  const [table, setTable] = useState(false);
  const days = ranges.find((option) => option.value === range)?.days ?? 90;
  const shown = visits.slice(-days);
  const label = ranges.find((option) => option.value === range)?.label ?? "";
  return (
    <Card className={className}>
      <CardHeader>
        {/* biome-ignore lint/a11y/useHeadingContent: the title text fills the heading */}
        <CardTitle render={<h3 />}>Area · interactive</CardTitle>
        <CardDescription>Site visitors by source. Pick a range; hover for the day.</CardDescription>
        <CardAction>
          <Select
            aria-label="Range"
            size="sm"
            value={range}
            onValueChange={(value) => setRange(value as Range)}
            className="w-40"
          >
            {ranges.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </Select>
          <ViewMenu name="Area · interactive" table={table} onToggle={() => setTable(!table)} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <Chart
          type="area"
          data={shown}
          index="date"
          series={[
            { key: "organic", label: "Organic" },
            { key: "paid", label: "Paid" },
          ]}
          stacked
          legend
          title={`Site visitors, ${label.toLowerCase()}`}
          description={`Site visitors by day and source, ${label.toLowerCase()}: organic and paid visits stacked, ${count.format(
            (shown[0]?.organic ?? 0) + (shown[0]?.paid ?? 0),
          )} on the first day and ${count.format(
            (shown.at(-1)?.organic ?? 0) + (shown.at(-1)?.paid ?? 0),
          )} on the last`}
          formatValue={(value) => count.format(value)}
          formatIndex={(value) => short.format(asDate(value))}
          formatTooltipIndex={(value) => long.format(asDate(value))}
          ticks={days === 90 ? 20 : days === 30 ? 7 : "all"}
          domain={[0, 500]}
          yTicks={[0, 100, 200, 300, 400, 500]}
          announce={(i) =>
            `${long.format(asDate(shown[i]?.date ?? ""))}, organic ${count.format(
              shown[i]?.organic ?? 0,
            )}, paid ${count.format(shown[i]?.paid ?? 0)}`
          }
          view={table ? "table" : "chart"}
          className={table ? undefined : "h-72"}
        />
      </CardContent>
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
