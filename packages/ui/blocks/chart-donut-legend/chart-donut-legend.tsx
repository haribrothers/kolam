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
import { paymentsByMethod } from "./data";

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** Payments in India by method as a donut beside a legend with each share. */
export function ChartDonutLegend({ className }: { className?: string }) {
  const [table, setTable] = useState(false);
  return (
    <Card className={className}>
      <CardHeader>
        {/* biome-ignore lint/a11y/useHeadingContent: the title text fills the heading */}
        <CardTitle render={<h3 />}>Donut · legend</CardTitle>
        <CardDescription>Payments in India by method, with a value legend.</CardDescription>
        <CardAction>
          <ViewMenu name="Donut · legend" table={table} onToggle={() => setTable(!table)} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <DonutChart
          data={paymentsByMethod}
          title="Payments by method"
          description="Payments in India by method: UPI 58%, Cards 27%, Net banking 11%, Wallets 4%"
          formatValue={(value) => rupees.format(value)}
          showTitle={false}
          className="justify-center gap-6"
          view={table ? "table" : "chart"}
        />
      </CardContent>
      <CardFooter className="mt-auto flex-col items-start gap-0.5">
        <p className="flex items-center gap-1.5 font-medium">
          ₹18.4 lakh collected <Icon name="arrow-up" size="sm" />
        </p>
        <p className="text-muted-foreground">June 2026, India only</p>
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
