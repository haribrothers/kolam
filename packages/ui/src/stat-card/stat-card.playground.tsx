"use client";

import { StatCard, type StatCardProps } from ".";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/** The default example's own values, which the playground starts from. */
export const defaults = {
  label: "Revenue",
  value: 52480,
  delta: 11.2,
  deltaText: "11.2%",
  deltaLabel: "vs last year",
};

/** One StatCard with exactly the props the docs preview sets. */
export function StatCardPlayground(props: Partial<StatCardProps>) {
  return (
    <div className="grid w-full max-w-xs">
      <StatCard
        label="Revenue"
        value={52480}
        format={(value) => money.format(value)}
        delta={11.2}
        deltaText="11.2%"
        deltaLabel="vs last year"
        {...props}
      />
    </div>
  );
}
