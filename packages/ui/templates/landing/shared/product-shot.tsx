"use client";

import { Motion } from "@kolamui/motion";
import "@kolamui/motion/styles.css";
import { Avatar } from "../../../src/avatar";
import { Chart } from "../../../src/chart";
import { Icon, type IconName } from "../../../src/icon";
import { StatCard } from "../../../src/stat-card";
import { header, product } from "./content";

const pages: { label: string; icon: IconName }[] = [
  { label: "Overview", icon: "home" },
  { label: "Reports", icon: "chart-bar" },
  { label: "Customers", icon: "users" },
  { label: "Invoices", icon: "file" },
  { label: "Settings", icon: "settings" },
];

const write = {
  money: (value: number) => `$${value.toFixed(1)}k`,
  count: (value: number) => value.toLocaleString("en-US"),
  percent: (value: number) => `${value.toFixed(1)}%`,
};

/**
 * The product, drawn with the kit's own cards and chart, so it takes the page's theme. To a screen
 * reader it is one picture with a name, and nothing inside it takes focus or clicks.
 */
export function ProductShot() {
  return (
    <div id="demo" className="scroll-mt-24 bg-background px-4 pb-11 sm:px-6">
      <Motion preset="fade-up" trigger="in-view" amount={0} className="mx-auto max-w-page">
        <div
          role="img"
          aria-label={`The ${header.brand} overview: revenue, new customers, churn and active users over a chart of the last twelve months`}
          data-slot="product-shot"
          className="rounded-2xl border border-border bg-background-sunken p-1.5 shadow-overlay sm:p-3"
        >
          <div
            aria-hidden="true"
            inert
            className="flex select-none overflow-hidden rounded-xl border border-border bg-background text-foreground"
          >
            <Navigation />
            <div className="flex min-w-0 flex-1 flex-col gap-3 p-3 sm:p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold text-lg">Overview</p>
                <p className="flex items-center gap-2 rounded-control border border-input px-2.5 py-1 text-muted-foreground text-xs">
                  <Icon name="calendar" size="sm" />
                  Last 12 months
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
                {product.stats.map(({ unit, ...stat }) => (
                  <StatCard
                    key={stat.label}
                    {...stat}
                    format={write[unit]}
                    goodDirection={stat.label === "Churn" ? "down" : "up"}
                    size="md"
                    deltaStyle="text"
                    className="gap-1! p-3! sm:p-3.5! [&_p]:text-xs **:data-[slot=stat-card-value]:text-xl!"
                  />
                ))}
              </div>
              <Revenue />
            </div>
          </div>
        </div>
      </Motion>
    </div>
  );
}

function Navigation() {
  return (
    <div className="hidden w-52 shrink-0 flex-col border-border border-e bg-sidebar p-2.5 md:flex">
      <p className="flex items-center gap-2 px-1.5 py-1.5 font-semibold text-sm">
        <span className="size-6 rounded-badge bg-primary" />
        {header.brand}
      </p>
      <ul className="mt-3 flex flex-col gap-0.5 text-sm">
        {pages.map(({ label, icon }, i) => (
          <li
            key={label}
            className={`flex h-8 items-center gap-2 rounded-control px-2 ${i === 0 ? "bg-nav-active font-medium" : "text-muted-foreground"}`}
          >
            <Icon name={icon} size="sm" />
            {label}
          </li>
        ))}
      </ul>
      <p className="mt-auto flex items-center gap-2 px-1.5 pt-3 text-xs">
        <Avatar name="Ana Ribeiro" size="sm" />
        <span className="font-medium">Ana Ribeiro</span>
      </p>
    </div>
  );
}

/** The chart, and the line Lumen writes about its last rise. */
function Revenue() {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-3 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <p className="font-semibold text-sm">Revenue</p>
        <p className="flex max-w-sm items-start gap-2 rounded-control bg-accent-subtle px-2.5 py-2 text-start text-xs leading-relaxed">
          <Icon name="sparkles" size="sm" className="mt-0.5 shrink-0 text-accent-text" />
          {product.insight}
        </p>
      </div>
      <Chart
        type="area"
        title="Monthly recurring revenue"
        description="Monthly recurring revenue rose from $38.2k in December to $84.2k in November."
        data={product.revenue}
        index="month"
        series={[{ key: "revenue", label: "Revenue" }]}
        formatValue={write.money}
        formatAxis={(value) => (value === 0 ? "0" : `$${value}k`)}
        ticks="alternate"
        highlightLast
        className="h-44 sm:h-60"
      />
    </div>
  );
}
