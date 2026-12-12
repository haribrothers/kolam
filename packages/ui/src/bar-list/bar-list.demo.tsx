"use client";

import { BarList, type BarListProps } from ".";

export function BarListDemo(preview: Partial<BarListProps>) {
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <p className="font-semibold text-base text-foreground">Traffic sources</p>
      <BarList
        aria-label="Traffic sources"
        formatValue={(value) => `${value}%`}
        data={[
          { name: "Organic search", value: 48 },
          { name: "Direct", value: 27 },
          { name: "Referral", value: 16 },
          { name: "Social", value: 9 },
        ]}
        {...preview}
      />
    </div>
  );
}
