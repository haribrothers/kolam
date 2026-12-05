"use client";

import { type ReactNode, useLayoutEffect, useRef } from "react";
import { GridIcon, ListIcon } from "../../demo/icons";
import { SegmentedControl } from ".";

function Panel({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <section
      className={
        wide
          ? "col-span-2 flex flex-col gap-3 rounded-card border border-border p-4"
          : "flex flex-col gap-3 rounded-card border border-border p-4"
      }
    >
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </section>
  );
}

const ranges = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

/** Marks the "Month" option with the forced focus state; options are rendered by the primitive. */
function FocusOnMonth({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const options = ref.current?.querySelectorAll('[role="radio"]');
    options?.[2]?.setAttribute("data-state-focus", "");
  });
  return <div ref={ref}>{children}</div>;
}

/** Every state on the Segmented control sheet: default, icons, focus, disabled option, full width, small. */
export function SegmentedControlStates() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-4">
      <Panel label="default">
        <SegmentedControl aria-label="Calendar range" options={ranges} defaultValue="week" />
      </Panel>
      <Panel label="with icons">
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
      </Panel>
      <Panel label="focus">
        <FocusOnMonth>
          <SegmentedControl aria-label="Calendar range" options={ranges} defaultValue="week" />
        </FocusOnMonth>
      </Panel>
      <Panel label="disabled option">
        <SegmentedControl
          aria-label="Billing period"
          options={[
            { value: "monthly", label: "Monthly" },
            { value: "yearly", label: "Yearly" },
            { value: "lifetime", label: "Lifetime", disabled: true },
          ]}
        />
      </Panel>
      <Panel label="full width" wide>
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
      </Panel>
      <Panel label="small">
        <SegmentedControl
          aria-label="Chart period"
          size="sm"
          options={[
            { value: "6m", label: "6M" },
            { value: "12m", label: "12M" },
          ]}
        />
      </Panel>
    </div>
  );
}
