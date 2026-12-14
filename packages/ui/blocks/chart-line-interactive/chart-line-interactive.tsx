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
import { type Measure, measures, responseTimes } from "./data";

const short = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const long = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const asDate = (value: string | number) => new Date(`${value}T00:00:00Z`);
const ms = (value: number) => `${Math.round(value)} ms`;
const average = (measure: Measure) =>
  responseTimes.reduce((sum, day) => sum + day[measure], 0) / responseTimes.length;
// The chart reads only the numbers; the incidents show in its tooltip.
const points = responseTimes.map(({ date, p50, p95 }) => ({ date, p50, p95 }));

/**
 * API response time over 30 days, with the measure picked in the header: each pick shows its
 * 30-day average. Hovering or moving along the chart with the arrow keys shows the day, and any
 * incident that day.
 */
export function ChartLineInteractive({ className }: { className?: string }) {
  const [measure, setMeasure] = useState<Measure>("p50");
  const [table, setTable] = useState(false);
  const label = measures.find((m) => m.key === measure)?.label ?? measure;
  return (
    <Card className={className}>
      <div className="-mx-(--card-pad) -mt-(--card-pad) flex flex-wrap border-border border-b">
        <CardHeader className="min-w-60 flex-1 p-(--card-pad)">
          {/* biome-ignore lint/a11y/useHeadingContent: the title text fills the heading */}
          <CardTitle render={<h3 />}>Line · interactive</CardTitle>
          <CardDescription>
            API response time. Pick the measure in the header; hover for the day.
          </CardDescription>
          <CardAction>
            <ViewMenu name="Line · interactive" table={table} onToggle={() => setTable(!table)} />
          </CardAction>
        </CardHeader>
        <fieldset className="m-0 flex border-0 p-0">
          <legend className="sr-only">Measure</legend>
          {measures.map((m) => (
            <button
              key={m.key}
              type="button"
              aria-pressed={measure === m.key}
              onClick={() => setMeasure(m.key)}
              className="flex min-w-32 cursor-pointer flex-col justify-center gap-0.5 border-border border-s px-5 py-3 text-start text-muted-foreground text-xs outline-none transition-colors duration-(--duration-fast) ease-standard hover:bg-muted focus-visible:shadow-focus-ring aria-pressed:bg-muted aria-pressed:text-foreground"
            >
              {m.label}
              <span className="font-semibold text-foreground text-xl tabular-nums">
                {ms(average(m.key))}
              </span>
            </button>
          ))}
        </fieldset>
      </div>
      <CardContent>
        <Chart
          type="line"
          data={points}
          index="date"
          series={[{ key: measure, label }]}
          title={`API ${label} response time, last 30 days`}
          description={`API ${label} response time by day, 14 May to 12 June 2026, steady near ${ms(
            average(measure),
          )} with a rise from 1 to 3 June during a slow search index`}
          formatValue={ms}
          formatIndex={(value) => short.format(asDate(value))}
          formatTooltipIndex={(value) => long.format(asDate(value))}
          tooltipNote={(i) => responseTimes[i]?.incident}
          ticks={7}
          domain={measure === "p50" ? [0, 300] : [0, 700]}
          yTicks={measure === "p50" ? [0, 100, 200, 300] : [0, 200, 400, 600]}
          announce={(i) => {
            const day = responseTimes[i];
            if (!day) return "";
            const parts = [long.format(asDate(day.date)), `${label} ${ms(day[measure])}`];
            return [...parts, day.incident].filter(Boolean).join(", ");
          }}
          view={table ? "table" : "chart"}
          className={table ? undefined : "h-64"}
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
