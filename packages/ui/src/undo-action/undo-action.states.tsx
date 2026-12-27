import type { ReactNode } from "react";
import { UndoAction } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-4">{children}</div>
    </section>
  );
}

/** Undo offered after a delete, with the ring alone and with the seconds in it. */
export function UndoActionStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="the ring emptying over 5 s">
        <UndoAction duration={15000} />
      </Panel>
      <Panel label="seconds in the ring, chart-2">
        <UndoAction duration={15000} showSeconds color="chart-2" message="Conversation archived" />
      </Panel>
    </div>
  );
}
