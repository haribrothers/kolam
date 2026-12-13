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
import { customersByCountry } from "./data";

const count = new Intl.NumberFormat("en-US");

/** Customers by country as horizontal bars, longest first, each labelled with its value. */
export function ChartBarHorizontal({ className }: { className?: string }) {
  const [table, setTable] = useState(false);
  return (
    <Card className={className}>
      <CardHeader>
        {/* biome-ignore lint/a11y/useHeadingContent: the title text fills the heading */}
        <CardTitle render={<h3 />}>Bar · horizontal</CardTitle>
        <CardDescription>Customers by country, longest first.</CardDescription>
        <CardAction>
          <ViewMenu name="Bar · horizontal" table={table} onToggle={() => setTable(!table)} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <Chart
          type="bar"
          orientation="horizontal"
          data={customersByCountry}
          index="country"
          series={[{ key: "customers", label: "Customers", color: 2 }]}
          valueLabels
          title="Customers by country"
          description="Customers by country: India 412, United States 318, Germany 142, United Kingdom 121, Brazil 88, Japan 64"
          formatValue={(value) => count.format(value)}
          barCategoryGap="28%"
          view={table ? "table" : "chart"}
          className={table ? undefined : "h-56"}
        />
      </CardContent>
      <CardFooter className="mt-auto flex-col items-start gap-0.5">
        <p className="flex items-center gap-1.5 font-medium">
          1,145 customers in six countries <Icon name="arrow-up" size="sm" />
        </p>
        <p className="text-muted-foreground">As of 12 June 2026</p>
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
