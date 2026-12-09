import type { ReactNode } from "react";
import { KolamPattern } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-6">{children}</div>
    </section>
  );
}

/** The three patterns drawn, one stopped a quarter of the way, and one in a chart colour. */
export function KolamPatternStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="lotus, sikku and wave">
        <KolamPattern name="lotus" />
        <KolamPattern name="sikku" />
        <KolamPattern name="wave" />
      </Panel>
      <Panel label="unfinished, and in chart-3">
        <KolamPattern name="lotus" unfinished />
        <KolamPattern name="sikku" lineColor="chart-3" />
      </Panel>
    </div>
  );
}
