import type { ReactNode } from "react";
import { KolamCheck } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-4">{children}</div>
    </section>
  );
}

/** The Kolam check drawn, at its three sizes and above its words. */
export function KolamCheckStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="24, 40 and 64 px">
        <KolamCheck size={24} />
        <KolamCheck size={40} />
        <KolamCheck size={64} />
      </Panel>
      <Panel label="above its words">
        <span className="flex flex-col items-center gap-2">
          <KolamCheck label="Theme published" />
          <span className="font-medium text-foreground text-sm" aria-hidden="true">
            Theme published
          </span>
        </span>
      </Panel>
    </div>
  );
}
