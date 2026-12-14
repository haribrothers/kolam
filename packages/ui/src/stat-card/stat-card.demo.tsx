"use client";

import { useState } from "react";
import { Button } from "../button";
import { StatCard, type StatCardProps } from ".";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function StatCardDemo(preview: Partial<StatCardProps>) {
  const [revenue, setRevenue] = useState(52480);
  return (
    <div className="grid w-full max-w-2xl gap-4 sm:grid-cols-2">
      <StatCard
        label="Revenue"
        value={revenue}
        format={(value) => money.format(value)}
        delta={11.2}
        deltaText="11.2%"
        deltaLabel="vs last year"
        action={
          <Button variant="outline" size="sm" onClick={() => setRevenue((v) => v + 1250)}>
            Add a sale
          </Button>
        }
        {...preview}
      />
      <StatCard
        label="Churn"
        value={2.1}
        format={(value) => `${value.toFixed(1)}%`}
        delta={0.3}
        deltaText="+0.3 pts"
        goodDirection="down"
        deltaStyle="text"
        size="md"
      />
    </div>
  );
}
