import type { ReactNode } from "react";
import { KolamSpinner } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-4">{children}</div>
    </section>
  );
}

/** The Kolam spinner at its three sizes, and in a chart colour. */
export function KolamSpinnerStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="24, 40 and 64 px">
        <KolamSpinner size={24} delay={0} />
        <KolamSpinner size={40} delay={0} />
        <KolamSpinner size={64} delay={0} />
      </Panel>
      <Panel label="chart-2, beside its words">
        <KolamSpinner color="chart-2" label="Publishing theme" delay={0} />
        <span className="font-medium text-foreground text-sm" aria-hidden="true">
          Publishing theme…
        </span>
      </Panel>
    </div>
  );
}
