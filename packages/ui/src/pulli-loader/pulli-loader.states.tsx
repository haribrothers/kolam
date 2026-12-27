import type { ReactNode } from "react";
import { PulliLoader } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-4">{children}</div>
    </section>
  );
}

/** The pulli loader as a row and a grid, at its three sizes and with more or fewer dots. */
export function PulliLoaderStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="row: 24, 40 and 64 px">
        <PulliLoader size={24} delay={0} />
        <PulliLoader size={40} delay={0} />
        <PulliLoader size={64} delay={0} />
      </Panel>
      <Panel label="grid of 3, 5 and 9 a side">
        <PulliLoader layout="grid" dots={3} delay={0} />
        <PulliLoader layout="grid" dots={5} delay={0} />
        <PulliLoader layout="grid" dots={9} size={64} delay={0} />
      </Panel>
    </div>
  );
}
