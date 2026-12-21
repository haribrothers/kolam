import type { ReactNode } from "react";
import { KolamStatus } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-4">{children}</div>
    </section>
  );
}

/** The kolam status in each state, and at its three sizes. */
export function KolamStatusStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="idle, working, done and error">
        <KolamStatus status="idle" />
        <KolamStatus status="working" />
        <KolamStatus status="done" />
        <KolamStatus status="error" />
      </Panel>
      <Panel label="24, 40 and 64 px, done">
        <KolamStatus status="done" size={24} />
        <KolamStatus status="done" size={40} />
        <KolamStatus status="done" size={64} />
      </Panel>
    </div>
  );
}
