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
import { signupsByPlan } from "./data";

const count = new Intl.NumberFormat("en-US");

/** This month's sign-ups by plan, stacked along a half ring with the total in the centre. */
export function ChartRadialStacked({ className }: { className?: string }) {
  const [table, setTable] = useState(false);
  return (
    <Card className={className}>
      <CardHeader>
        {/* biome-ignore lint/a11y/useHeadingContent: the title text fills the heading */}
        <CardTitle render={<h3 />}>Radial · stacked</CardTitle>
        <CardDescription>This month's sign-ups split by plan on a half ring.</CardDescription>
        <CardAction>
          <ViewMenu name="Radial · stacked" table={table} onToggle={() => setTable(!table)} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <RadialChart
          variant="half"
          data={signupsByPlan}
          title="Sign-ups by plan"
          description="1,920 sign-ups by plan: Free 62%, Pro 28%, Team 10%"
          total="1,920"
          totalLabel="sign-ups"
          formatValue={(value) => count.format(value)}
          view={table ? "table" : "chart"}
        />
      </CardContent>
      <CardFooter className="mt-auto flex-col items-start gap-0.5">
        <p className="flex items-center gap-1.5 font-medium">
          Up 8.4% on May <Icon name="arrow-up" size="sm" />
        </p>
        <p className="text-muted-foreground">June 2026</p>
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
