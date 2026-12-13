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
import { trafficSources } from "./data";

const count = new Intl.NumberFormat("en-US");

/** Traffic sources as a donut with each segment labelled beside it. */
export function ChartDonutLabel({ className }: { className?: string }) {
  const [table, setTable] = useState(false);
  return (
    <Card className={className}>
      <CardHeader>
        {/* biome-ignore lint/a11y/useHeadingContent: the title text fills the heading */}
        <CardTitle render={<h3 />}>Donut · labelled</CardTitle>
        <CardDescription>Traffic sources, labelled at each slice.</CardDescription>
        <CardAction>
          <ViewMenu name="Donut · labelled" table={table} onToggle={() => setTable(!table)} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <DonutChart
          data={trafficSources}
          title="Traffic sources"
          description="Visits by traffic source: Organic 48%, Direct 27%, Referral 16%, Social 9%"
          formatValue={(value) => `${count.format(value)} visits`}
          labels
          legend="none"
          view={table ? "table" : "chart"}
        />
      </CardContent>
      <CardFooter className="mt-auto flex-col items-start gap-0.5">
        <p className="flex items-center gap-1.5 font-medium">
          Organic search leads <Icon name="arrow-up" size="sm" />
        </p>
        <p className="text-muted-foreground">Last 30 days</p>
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
