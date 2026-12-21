import type { ReactNode } from "react";
import { Dial } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-end gap-5">{children}</div>
    </section>
  );
}

/** The dial at its three sizes, with and without the trail and marks, and disabled. */
export function DialStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="64, 96 and 128 px, with the trail">
        <Dial size="sm" defaultValue={20} trail />
        <Dial size="md" defaultValue={55} trail />
        <Dial size="lg" defaultValue={90} trail />
      </Panel>
      <Panel label="no trail, no marks, chart-3, disabled">
        <Dial defaultValue={40} />
        <Dial defaultValue={40} ticks={false} trail color="chart-3" />
        <Dial defaultValue={40} disabled />
      </Panel>
    </div>
  );
}
