"use client";

import { useState } from "react";
import { GridIcon, ListIcon } from "../../demo/icons";
import { SegmentedControl, type SegmentedControlProps } from ".";

const ranges = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

export function SegmentedControlDemo(preview: Partial<SegmentedControlProps>) {
  const [range, setRange] = useState("week");
  return (
    <div className="flex max-w-md flex-col items-start gap-6">
      <SegmentedControl
        aria-label="Calendar range"
        options={ranges}
        value={range}
        onValueChange={setRange}
        {...preview}
      />
      <SegmentedControl
        aria-label="Layout"
        options={[
          {
            value: "grid",
            label: (
              <>
                <GridIcon />
                Grid
              </>
            ),
          },
          {
            value: "list",
            label: (
              <>
                <ListIcon />
                List
              </>
            ),
          },
        ]}
      />
      <SegmentedControl
        aria-label="Billing period"
        options={[
          { value: "monthly", label: "Monthly" },
          { value: "yearly", label: "Yearly" },
          { value: "lifetime", label: "Lifetime", disabled: true },
        ]}
      />
      <SegmentedControl
        aria-label="Appearance"
        fullWidth
        defaultValue="system"
        options={[
          { value: "light", label: "Light" },
          { value: "dark", label: "Dark" },
          { value: "system", label: "System" },
        ]}
      />
      <SegmentedControl
        aria-label="Chart period"
        size="sm"
        options={[
          { value: "6m", label: "6M" },
          { value: "12m", label: "12M" },
        ]}
      />
    </div>
  );
}
