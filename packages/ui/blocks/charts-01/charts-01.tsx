"use client";

import { type ReactNode, useState } from "react";
import { Icon } from "../../lib/icon/icon";
import { BarList } from "../../src/bar-list";
import { Button } from "../../src/button";
import { Card } from "../../src/card";
import { Chart, ChartTable, DonutChart, Sparkline } from "../../src/chart";
import { DropdownMenu, DropdownMenuItem } from "../../src/dropdown-menu";
import { SegmentedControl } from "../../src/segmented-control";
import { StatCard } from "../../src/stat-card";
import { type Kpi, type Range, type RangeData, sampleData } from "./sample-data";

export interface Charts01Props {
  /** The numbers for each date range. Defaults to the fictional sample. */
  data?: Record<Range, RangeData>;
  /** The range shown first. */
  defaultRange?: Range;
}

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const compactMoney = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 0,
});
const count = new Intl.NumberFormat("en-US");

/** Thousands of dollars in words: 18 below 10 thousand gets one decimal (1.4). */
const thousands = (value: number) => {
  const k = value / 1000;
  return k >= 10 ? String(Math.round(k)) : k.toFixed(1);
};

const spans: Record<Range, { unit: string; from: string; to: string }> = {
  "12m": { unit: "month", from: "January", to: "December" },
  "30d": { unit: "day", from: "November 12", to: "December 11" },
  "7d": { unit: "weekday", from: "Monday", to: "Sunday" },
};

/** The Revenue chart's text alternative, such as "Revenue by month, January to December, …". */
export function revenueDescription(range: Range, values: number[]): string {
  const span = spans[range];
  const first = values[0] ?? 0;
  const last = values.at(-1) ?? 0;
  const trend = last >= first ? "rising" : "falling";
  return `Revenue by ${span.unit}, ${span.from} to ${span.to}, ${trend} from ${thousands(first)} to ${thousands(last)} thousand dollars`;
}

/** A sparkline's accessible name, such as "Sign-ups trending up". */
export function trendSentence(label: string, series: number[]): string {
  const name = label === "New sign-ups" ? "Sign-ups" : label;
  const first = series[0] ?? 0;
  const last = series.at(-1) ?? 0;
  const way = last > first ? "up" : last < first ? "down" : "flat";
  return `${name} trending ${way}`;
}

const formatKpi = (kpi: Kpi) => (value: number) =>
  kpi.format === "percent" ? `${value.toFixed(1)}%` : count.format(Math.round(value));

/** Runs `action` when a menu item is chosen, under either primitive. */
const choose = (action: () => void) => ({ onClick: action, onSelect: action });

/** A chart card's "⋯" menu: show the chart as a table, or back as a chart. */
function ViewMenu({
  name,
  table,
  onToggle,
  inverted = false,
}: {
  name: string;
  table: boolean;
  onToggle: () => void;
  inverted?: boolean;
}) {
  return (
    <DropdownMenu
      align="end"
      trigger={
        <Button
          variant="ghost"
          size="icon"
          aria-label={`${name} options`}
          className={inverted ? "text-muted-foreground" : undefined}
        >
          <Icon name="more-horizontal" />
        </Button>
      }
    >
      <DropdownMenuItem {...choose(onToggle)}>
        {table ? "Show as chart" : "Show as table"}
      </DropdownMenuItem>
    </DropdownMenu>
  );
}

function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <Card className={className}>{children}</Card>;
}

/**
 * A dashboard of number-first charts with one date range for every card: the Revenue area chart
 * whose headline shows the month under the pointer or keyboard, a glowing Active users card with
 * 14 daily bars, three KPI cards with sparklines, a Plan mix donut and a Traffic sources bar
 * list. Every card's "⋯" menu shows its numbers as a table. It ships with fictional sample data.
 */
export function Charts01({ data = sampleData, defaultRange = "12m" }: Charts01Props) {
  const [range, setRange] = useState<Range>(defaultRange);
  const [tables, setTables] = useState<Record<string, boolean>>({});
  const [active, setActive] = useState<number | null>(null);
  const current = data[range];
  const revenue = current.revenue;
  const marked = active === null ? undefined : revenue[active];
  const toggle = (id: string) => setTables((t) => ({ ...t, [id]: !t[id] }));
  const revenueData = revenue.map((point) => ({ at: point.at, revenue: point.value }));
  const usersData = current.activeUsers.map((value, i) => ({ day: `Day ${i + 1}`, users: value }));

  return (
    <div data-slot="charts-01" className="flex w-full flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="h2 text-foreground">Charts</h2>
          <p className="text-muted-foreground">
            Number first, chart second. One accent per chart, soft gradients, quiet axes. Sample
            data.
          </p>
        </div>
        <SegmentedControl
          aria-label="Date range"
          value={range}
          onValueChange={(value) => {
            setRange(value as Range);
            setActive(null);
          }}
          options={[
            { value: "7d", label: "7d" },
            { value: "30d", label: "30d" },
            { value: "12m", label: "12m" },
          ]}
        />
      </header>

      <div className="grid gap-4 lg:grid-cols-3">
        <StatCard
          className="lg:col-span-2"
          label="Revenue"
          value={revenue.at(-1)?.value ?? 0}
          format={(value) => money.format(value)}
          display={marked ? money.format(marked.value) : undefined}
          delta={current.revenueDelta}
          deltaText={`${current.revenueDelta}%`}
          deltaLabel={marked ? marked.label : current.revenueCompare}
          action={
            <ViewMenu
              name="Revenue"
              table={Boolean(tables.revenue)}
              onToggle={() => toggle("revenue")}
            />
          }
        >
          <Chart
            type="area"
            data={revenueData}
            index="at"
            series={[{ key: "revenue", label: "Revenue" }]}
            title="Revenue"
            description={revenueDescription(
              range,
              revenue.map((point) => point.value),
            )}
            formatValue={(value) => money.format(value)}
            formatAxis={(value) => compactMoney.format(value).replace(/\$/, "").toLowerCase()}
            ticks={range === "12m" ? "alternate" : range === "30d" ? 5 : "all"}
            highlightLast
            activeIndex={active}
            onActiveIndexChange={setActive}
            announce={(i) => `${revenue[i]?.spoken ?? ""}, ${money.format(revenue[i]?.value ?? 0)}`}
            view={tables.revenue ? "table" : "chart"}
            className={tables.revenue ? undefined : "h-60"}
          />
        </StatCard>

        <StatCard
          variant="glow"
          label="Active users"
          value={current.activeUsersNow}
          format={(value) => count.format(Math.round(value))}
          deltaLabel={current.activeUsersChange}
          action={
            <ViewMenu
              name="Active users"
              table={Boolean(tables.users)}
              onToggle={() => toggle("users")}
              inverted
            />
          }
        >
          <Chart
            type="bar"
            data={usersData}
            index="day"
            series={[{ key: "users", label: "Active users" }]}
            title="Active users, last 14 days"
            description={`Active users over the last 14 days, from ${count.format(
              current.activeUsers[0] ?? 0,
            )} to ${count.format(current.activeUsers.at(-1) ?? 0)}`}
            formatValue={(value) => count.format(value)}
            formatIndex={() => ""}
            solidFrom={current.solidFrom}
            yAxis={false}
            view={tables.users ? "table" : "chart"}
            className={tables.users ? undefined : "h-48 [&_.recharts-cartesian-grid]:hidden"}
          />
        </StatCard>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {current.kpis.map((kpi) => {
          const id = `kpi-${kpi.label}`;
          const format = formatKpi(kpi);
          return (
            <StatCard
              key={kpi.label}
              size="md"
              label={kpi.label}
              value={kpi.value}
              format={format}
              delta={kpi.delta}
              deltaText={kpi.deltaText}
              deltaStyle="text"
              goodDirection={kpi.goodDirection}
              action={
                <ViewMenu
                  name={kpi.label}
                  table={Boolean(tables[id])}
                  onToggle={() => toggle(id)}
                />
              }
            >
              {tables[id] ? (
                <ChartTable
                  title={kpi.label}
                  columns={["Point", kpi.label]}
                  rows={kpi.series.map((value, i) => [String(i + 1), format(value)])}
                />
              ) : (
                <Sparkline
                  data={kpi.series}
                  color={kpi.color}
                  label={trendSentence(kpi.label, kpi.series)}
                />
              )}
            </StatCard>
          );
        })}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel>
          <div className="flex items-start justify-between gap-3">
            <DonutChart
              className="flex-1"
              title="Plan mix"
              data={current.planMix}
              description={`Customers by plan: ${percentages(current.planMix)}`}
              total={count.format(sum(current.planMix))}
              totalLabel="customers"
              formatValue={(value) => `${count.format(value)} customers`}
              view={tables.plans ? "table" : "chart"}
            />
            <ViewMenu
              name="Plan mix"
              table={Boolean(tables.plans)}
              onToggle={() => toggle("plans")}
            />
          </div>
        </Panel>
        <Panel>
          <div className="flex items-start justify-between gap-3">
            <p className="font-semibold text-base text-foreground">Traffic sources</p>
            <ViewMenu
              name="Traffic sources"
              table={Boolean(tables.traffic)}
              onToggle={() => toggle("traffic")}
            />
          </div>
          {tables.traffic ? (
            <ChartTable
              title="Traffic sources"
              columns={["Source", "Share"]}
              rows={current.traffic.map((item) => [item.name, `${item.value}%`])}
            />
          ) : (
            <BarList
              aria-label="Traffic sources"
              data={current.traffic}
              formatValue={(value) => `${value}%`}
            />
          )}
        </Panel>
      </div>
    </div>
  );
}

const sum = (items: { value: number }[]) => items.reduce((total, item) => total + item.value, 0);

/** "Free 52%, Pro 31%, Team 12%, Business 5%". */
function percentages(items: { name: string; value: number }[]): string {
  const total = sum(items) || 1;
  return items.map((item) => `${item.name} ${Math.round((item.value / total) * 100)}%`).join(", ");
}
