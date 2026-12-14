"use client";

import { useState } from "react";
import { BarList } from "../../src/bar-list";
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
import { ChartTable } from "../../src/chart";
import { DropdownMenu, DropdownMenuItem } from "../../src/dropdown-menu";
import { Icon } from "../../src/icon";
import { trafficSources } from "./data";

/** Traffic sources ranked as a bar list: the longest bar fills the row, the rest to scale. */
export function ChartBarList({ className }: { className?: string }) {
  const [table, setTable] = useState(false);
  return (
    <Card className={className}>
      <CardHeader>
        {/* biome-ignore lint/a11y/useHeadingContent: the title text fills the heading */}
        <CardTitle render={<h3 />}>Bar list</CardTitle>
        <CardDescription>Traffic sources, ranked. The longest bar fills the row.</CardDescription>
        <CardAction>
          <ViewMenu name="Bar list" table={table} onToggle={() => setTable(!table)} />
        </CardAction>
      </CardHeader>
      <CardContent>
        {table ? (
          <ChartTable
            title="Traffic sources"
            columns={["Source", "Share"]}
            rows={trafficSources.map((source) => [source.name, `${source.value}%`])}
          />
        ) : (
          <BarList
            aria-label="Traffic sources"
            data={trafficSources}
            formatValue={(value) => `${value}%`}
            colors="single"
          />
        )}
      </CardContent>
      <CardFooter className="mt-auto flex-col items-start gap-0.5">
        <p className="flex items-center gap-1.5 font-medium">
          Organic up 4 points <Icon name="arrow-up" size="sm" />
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
