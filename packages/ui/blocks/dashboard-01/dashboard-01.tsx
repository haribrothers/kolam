"use client";

import { type ReactNode, useEffect, useLayoutEffect, useState } from "react";
import { downloadCsv } from "../../lib/csv/csv";
import { Avatar } from "../../src/avatar";
import { Button } from "../../src/button";
import { Card } from "../../src/card";
import { Chart, chartColor, DonutChart, Sparkline } from "../../src/chart";
import { Item, ItemActions, ItemContent, ItemGroup, ItemMedia, ItemTitle } from "../../src/item";
import { SegmentedControl } from "../../src/segmented-control";
import { Skeleton, SkeletonRegion } from "../../src/skeleton";
import { StatCard } from "../../src/stat-card";
import { Switch } from "../../src/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../src/table";
import {
  axisTicks,
  compactMoney,
  compareLabels,
  kpiDelta,
  kpiValue,
  longAgo,
  money,
  overviewCsv,
  pointLabel,
  pointTitle,
  rangeFromSearch,
  shortAgo,
  signed,
} from "./format";
import {
  type Activity,
  type Customer,
  type Kpi,
  lumen,
  type Range,
  type RangeData,
  ranges,
} from "./sample-data";

export interface Dashboard01Props {
  /** The numbers for each range. Without them the block shows its sample content. */
  data?: Record<Range, RangeData>;
  /** The page's heading. */
  title?: string;
  /** The customers in the table, largest first. */
  customers?: Customer[];
  /** Where "View all" over the customers leads. */
  customersHref?: string;
  /** What happened lately, newest first. */
  activity?: Activity[];
  /** The range shown without `?range=` in the address. On the server pass the address's own. */
  defaultRange?: Range;
  /** Called with the range someone picks, such as to load its numbers. */
  onRangeChange?: (range: Range) => void;
  /** Gets the file "Export" makes, in place of the browser's download. */
  onExport?: (file: { name: string; csv: string }) => void;
  /** Shows skeletons in the shape of the cards while the numbers load. */
  loading?: boolean;
  className?: string;
}

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** The range on show, kept in the address as `?range=7d`. */
function useRange(defaultRange: Range, onChange: ((range: Range) => void) | undefined) {
  const [range, setRange] = useState(defaultRange);
  // Read after the first render, so it matches the server's.
  useIsomorphicLayoutEffect(() => {
    const asked = rangeFromSearch(window.location.search);
    if (asked) setRange(asked);
  }, []);
  const pick = (next: Range) => {
    setRange(next);
    onChange?.(next);
    const url = new URL(window.location.href);
    url.searchParams.set("range", next);
    try {
      window.history.replaceState(window.history.state, "", url);
    } catch {
      // A sandboxed frame can't change its address; the range still holds here.
    }
  };
  return [range, pick] as const;
}

/**
 * An overview page: four numbers with their change, revenue against the period before, revenue by
 * plan, the largest customers and what happened lately, for a range kept in the address. On its
 * own it shows sample content; give it `data` and it shows only what you pass.
 */
export function Dashboard01({
  className,
  defaultRange = "30d",
  onRangeChange,
  onExport,
  loading = false,
  ...props
}: Dashboard01Props) {
  const { data, title, customers, customersHref, activity } =
    props.data === undefined
      ? { ...lumen, ...props, data: lumen.data }
      : { ...props, data: props.data };
  const [range, setRange] = useRange(defaultRange, onRangeChange);
  const [compare, setCompare] = useState(true);
  const current = data[range];
  const exportCsv = () => {
    const file = overviewCsv(range, current);
    if (onExport) onExport(file);
    else downloadCsv(file.name, file.csv);
  };
  return (
    <div
      data-slot="dashboard-01"
      className={`@container bg-background p-4 text-foreground sm:p-6 ${className ?? ""}`}
    >
      <header className="mb-4 flex flex-wrap items-center gap-2.5">
        {title ? <h1 className="h3 me-auto">{title}</h1> : null}
        <SegmentedControl
          aria-label="Range"
          value={range}
          onValueChange={(value) => setRange(value as Range)}
          options={ranges.map((value) => ({ value, label: value }))}
        />
        <div className="flex h-control items-center rounded-control border border-input bg-surface px-3 pointer-coarse:h-touch-min">
          <Switch size="sm" label="Compare" checked={compare} onCheckedChange={setCompare} />
        </div>
        <Button onClick={exportCsv} disabled={loading}>
          Export
        </Button>
      </header>
      {loading ? (
        <Loading customers={customers?.length} activity={activity?.length} />
      ) : (
        <div className="flex flex-col gap-3">
          <KpiGrid>
            {current.kpis.map((kpi) => (
              <KpiCard key={kpi.label} kpi={kpi} compareLabel={compareLabels[range]} />
            ))}
          </KpiGrid>
          <div className={pair}>
            <RevenueCard range={range} data={current} compare={compare} />
            <PlansCard plans={current.plans} />
          </div>
          {customers || activity ? (
            <div className={customers && activity ? pair : ""}>
              {customers ? <CustomersCard customers={customers} href={customersHref} /> : null}
              {activity ? <ActivityCard activity={activity} /> : null}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

/** A wide card beside a narrow one; under 1024 px they stack. */
const pair = "grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]";
const chartHeight = "h-72";

function KpiGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-3 @lg:grid-cols-2 @4xl:grid-cols-4">{children}</div>;
}

/** "Churn trending down", the name of its sparkline. */
function trend({ label, series }: Kpi): string {
  const change = (series.at(-1) ?? 0) - (series[0] ?? 0);
  return `${label} trending ${change > 0 ? "up" : change < 0 ? "down" : "flat"}`;
}

function KpiCard({ kpi, compareLabel }: { kpi: Kpi; compareLabel: string }) {
  return (
    <StatCard
      size="md"
      label={kpi.label}
      value={kpi.value}
      format={kpiValue(kpi)}
      delta={kpi.delta}
      deltaText={kpiDelta(kpi)}
      deltaLabel={compareLabel}
      goodDirection={kpi.goodDirection}
      action={
        <Sparkline
          data={kpi.series}
          color={kpi.color}
          label={trend(kpi)}
          className="h-8 w-20 shrink-0"
        />
      }
      // The change carries its own sign, so it needs no arrow. The number has a line of its own.
      className="gap-1! p-4! [&_[data-slot=stat-card-delta-label]]:text-xs [&_[data-slot=stat-card-delta]_svg]:hidden [&_[data-slot=stat-card-value]]:w-full"
    />
  );
}

/** A card with a heading, and something at the end of its line. */
function Panel({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card>
      <div className="flex min-h-6 flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 className="font-semibold text-base">{title}</h2>
        {aside}
      </div>
      {children}
    </Card>
  );
}

function RevenueCard({
  range,
  data,
  compare,
}: {
  range: Range;
  data: RangeData;
  compare: boolean;
}) {
  const { revenue } = data;
  const sum = revenue.reduce((total, point) => total + point.value, 0);
  const first = revenue[0];
  const last = revenue.at(-1);
  return (
    <Panel
      title="Revenue"
      aside={
        <ul aria-label="Revenue, series" className="flex gap-4 text-muted-foreground text-sm">
          <LegendEntry className="border-chart-1">This period</LegendEntry>
          {compare ? (
            <LegendEntry className="border-chart-other border-dashed">Previous</LegendEntry>
          ) : null}
        </ul>
      }
    >
      <Chart
        type="area"
        title="Revenue"
        description={`Revenue by ${range === "12m" ? "month" : "day"}, ${first ? pointTitle(first.at) : ""} to ${last ? pointTitle(last.at) : ""}, ${money(sum)} in all`}
        data={revenue.map(({ at, value, previous }) => ({ at, value, previous }))}
        index="at"
        series={[
          { key: "value", label: "This period" },
          { key: "previous", label: "Previous", dashed: true },
        ]}
        hidden={compare ? [] : ["previous"]}
        formatValue={money}
        formatAxis={compactMoney}
        formatIndex={pointLabel}
        formatTooltipIndex={pointTitle}
        ticks={axisTicks(revenue.length)}
        className={chartHeight}
      />
    </Panel>
  );
}

function LegendEntry({ className, children }: { className: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-1.5">
      <span aria-hidden="true" className={`w-4 border-t-(length:--ring-width) ${className}`} />
      {children}
    </li>
  );
}

function PlansCard({ plans }: { plans: RangeData["plans"] }) {
  const sum = plans.reduce((total, plan) => total + plan.value, 0);
  return (
    <Panel title="Revenue by plan">
      <DonutChart
        title="Revenue by plan"
        showTitle={false}
        data={plans}
        total={compactMoney(sum)}
        totalLabel="Total"
        formatValue={money}
        valueLabel="Revenue"
        legendValues
        className="my-auto gap-x-8! gap-y-4!"
      />
    </Panel>
  );
}

const changeTone = (change: number) =>
  change > 0 ? "text-success-text" : change < 0 ? "text-danger-text" : "text-muted-foreground";

function CustomersCard({ customers, href }: { customers: Customer[]; href: string | undefined }) {
  return (
    <Panel
      title="Top customers"
      aside={
        href ? (
          <Button variant="link" className="h-auto!" render={<a href={href} />}>
            View all
          </Button>
        ) : null
      }
    >
      <Table aria-label="Top customers" className="-mt-2">
        <TableHeader>
          <TableRow>
            <TableHead>Customer</TableHead>
            <TableHead>Plan</TableHead>
            <TableHead numeric>MRR</TableHead>
            <TableHead numeric>Change</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {customers.map((customer) => (
            <TableRow key={customer.name}>
              <TableCell className="whitespace-nowrap">
                <span className="flex items-center gap-2">
                  <span aria-hidden="true" className="flex">
                    <Avatar name={customer.name} size="sm" shape="square" />
                  </span>
                  {customer.name}
                </span>
              </TableCell>
              <TableCell className="whitespace-nowrap text-muted-foreground">
                {customer.plan}
              </TableCell>
              <TableCell numeric className="font-medium">
                {money(customer.mrr)}
              </TableCell>
              <TableCell numeric className={changeTone(customer.change)}>
                {signed(customer.change, money)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Panel>
  );
}

function ActivityCard({ activity }: { activity: Activity[] }) {
  return (
    <Panel title="Recent activity">
      <ItemGroup className="-my-1 gap-0!">
        {activity.map((entry) => (
          <Item
            key={entry.text}
            size="sm"
            className="min-h-9! items-baseline! border-0! bg-transparent! px-0! py-1.5!"
          >
            <ItemMedia>
              <span
                aria-hidden="true"
                className="size-2 rounded-full"
                style={{ background: chartColor(entry.color) }}
              />
            </ItemMedia>
            <ItemContent>
              <ItemTitle className="whitespace-normal font-normal">{entry.text}</ItemTitle>
            </ItemContent>
            <ItemActions className="text-muted-foreground text-xs tabular-nums">
              <span aria-hidden="true">{shortAgo(entry.hoursAgo)}</span>
              <span className="sr-only">{longAgo(entry.hoursAgo)}</span>
            </ItemActions>
          </Item>
        ))}
      </ItemGroup>
    </Panel>
  );
}

const rows = (count: number) => Array.from({ length: count }, (_, i) => i);

/** The page's cards with skeletons in the places of their numbers, charts and rows. */
function Loading({ customers = 0, activity = 0 }: { customers?: number; activity?: number }) {
  const heading = <Skeleton width={110} height={16} className="my-1" />;
  return (
    <SkeletonRegion label="Loading the overview" className="flex flex-col gap-3">
      <KpiGrid>
        {rows(4).map((i) => (
          <Card key={i} data-part="kpi" padding="md" className="gap-1! rounded-xl!">
            <div className="flex h-8 justify-between">
              <Skeleton width={84} height={14} className="my-0.75" />
              <Skeleton shape="rect" width={80} height={32} />
            </div>
            <Skeleton width={120} height={26} className="my-1" />
            <Skeleton width={170} height={14} className="mt-1 mb-0.5" />
          </Card>
        ))}
      </KpiGrid>
      <div className={pair}>
        <Card data-part="revenue">
          {heading}
          <Skeleton shape="rect" className={chartHeight} />
        </Card>
        <Card data-part="plans">
          {heading}
          <div className="my-auto flex flex-wrap items-center gap-x-8 gap-y-4">
            <Skeleton shape="circle" width={176} height={176} className="mx-auto" />
            <div className="flex min-w-48 flex-1 flex-col gap-1">
              {rows(3).map((i) => (
                <Skeleton key={i} height={14} className="my-2.25" />
              ))}
            </div>
          </div>
        </Card>
      </div>
      {customers || activity ? (
        <div className={customers && activity ? pair : ""}>
          {customers ? (
            <Card data-part="customers">
              {heading}
              <div className="-mt-2 flex flex-col">
                {rows(customers + 1).map((i) => (
                  <div key={i} className="flex h-table-row items-center">
                    <Skeleton height={14} />
                  </div>
                ))}
              </div>
            </Card>
          ) : null}
          {activity ? (
            <Card data-part="activity">
              {heading}
              <div className="-my-1 flex flex-col">
                {rows(activity).map((i) => (
                  <div key={i} className="flex h-9 items-center">
                    <Skeleton height={14} />
                  </div>
                ))}
              </div>
            </Card>
          ) : null}
        </div>
      ) : null}
    </SkeletonRegion>
  );
}
