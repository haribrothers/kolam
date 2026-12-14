"use client";

import { useState } from "react";
import { Button } from "../../src/button";
import { ChartTable, chartColor } from "../../src/chart";
import { DropdownMenu, DropdownMenuItem } from "../../src/dropdown-menu";
import { Icon } from "../../src/icon";
import { StatCard } from "../../src/stat-card";
import { budget, spend } from "./data";

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
const shortRupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 1,
});

/**
 * A number first: ad spend so far against the quarter's budget, with a bar split by channel
 * and a legend naming each channel's spend.
 */
export function ChartStatProgress({ className }: { className?: string }) {
  const [table, setTable] = useState(false);
  const spent = spend.reduce((sum, channel) => sum + channel.value, 0);
  const share = (value: number) => (value / budget) * 100;
  return (
    <StatCard
      className={className}
      label="Ad spend this quarter"
      value={spent}
      format={(value) => rupees.format(Math.round(value))}
      deltaLabel={`of ${rupees.format(budget)} budget · ${Math.round(share(spent))}%`}
      action={
        <ViewMenu name="Ad spend this quarter" table={table} onToggle={() => setTable(!table)} />
      }
    >
      {table ? (
        <ChartTable
          title="Ad spend by channel"
          columns={["Channel", "Spent", "Share of budget"]}
          rows={spend.map((channel) => [
            channel.name,
            rupees.format(channel.value),
            `${Math.round(share(channel.value))}%`,
          ])}
        />
      ) : (
        <div className="flex flex-col gap-3">
          <div
            role="img"
            aria-label={`Spent ${Math.round(share(spent))}% of the budget: ${spend
              .map((channel) => `${channel.name} ${Math.round(share(channel.value))}%`)
              .join(", ")}`}
            className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-muted"
          >
            {spend.map((channel, i) => (
              <span
                key={channel.name}
                className="h-full"
                style={{ width: `${share(channel.value)}%`, background: chartColor(i + 1) }}
              />
            ))}
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground text-xs">
            {spend.map((channel, i) => (
              <li key={channel.name} className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full"
                  style={{ background: chartColor(i + 1) }}
                />
                {channel.name} {shortRupees.format(channel.value)}
              </li>
            ))}
          </ul>
        </div>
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
