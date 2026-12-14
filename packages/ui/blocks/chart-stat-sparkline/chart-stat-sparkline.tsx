"use client";

import { useState } from "react";
import { Button } from "../../src/button";
import { ChartTable, Sparkline } from "../../src/chart";
import { DropdownMenu, DropdownMenuItem } from "../../src/dropdown-menu";
import { Icon } from "../../src/icon";
import { StatCard } from "../../src/stat-card";
import { mrrChange, mrrTrend } from "./data";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/** A number first: monthly recurring revenue, its change on last month and an eight-month trend. */
export function ChartStatSparkline({ className }: { className?: string }) {
  const [table, setTable] = useState(false);
  return (
    <StatCard
      className={className}
      label="Monthly recurring revenue"
      value={mrrTrend.at(-1) ?? 0}
      format={(value) => money.format(Math.round(value))}
      delta={mrrChange}
      deltaText={`${mrrChange}%`}
      deltaLabel="vs last month"
      action={
        <ViewMenu
          name="Monthly recurring revenue"
          table={table}
          onToggle={() => setTable(!table)}
        />
      }
    >
      {table ? (
        <ChartTable
          title="Monthly recurring revenue, last eight months"
          columns={["Months ago", "MRR"]}
          rows={mrrTrend.map((value, i) => [String(mrrTrend.length - 1 - i), money.format(value)])}
        />
      ) : (
        <Sparkline data={mrrTrend} label="Monthly recurring revenue trending up" className="h-16" />
      )}
    </StatCard>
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
