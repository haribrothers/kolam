import type { ReactNode } from "react";
import { Meter } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** Every state on the Meter sheet: low, high (nearly full) and full. */
export function MeterStates() {
  return (
    <div className="grid max-w-4xl grid-cols-3 gap-4">
      <Panel label="low">
        <Meter value={2.1} max={10} label="Storage" valueText="2.1 of 10 GB" />
      </Panel>
      <Panel label="high">
        <Meter value={8} max={10} high={8} label="Seats" />
      </Panel>
      <Panel label="full">
        <Meter
          value={500}
          max={500}
          high={400}
          label="AI generations"
          valueText="500 of 500"
          levelText={{ full: "Limit reached this month" }}
        />
      </Panel>
    </div>
  );
}
