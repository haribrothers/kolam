"use client";

import type { ReactNode } from "react";
import { Temporal } from "temporal-polyfill";
import { RecurrenceEditor } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col items-start gap-3">{children}</div>
    </section>
  );
}

const start = Temporal.PlainDate.from("2026-11-30");

/** Every state on the Recurrence editor sheet: weekly and monthly, plus the other ends and modes. */
export function RecurrenceEditorStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-4">
      <Panel label="weekly">
        <RecurrenceEditor start={start} defaultValue="FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;COUNT=10" />
      </Panel>
      <Panel label="monthly">
        <RecurrenceEditor start={start} defaultValue="FREQ=MONTHLY;BYDAY=-1MO" />
      </Panel>
      <Panel label="ends on a date">
        <RecurrenceEditor
          start={start}
          defaultValue="FREQ=WEEKLY;INTERVAL=2;BYDAY=TH;UNTIL=20261231"
        />
      </Panel>
      <Panel label="advanced">
        <RecurrenceEditor start={start} variant="advanced" defaultValue="FREQ=MONTHLY;BYDAY=-1MO" />
      </Panel>
      <Panel label="yearly">
        <RecurrenceEditor start={start} defaultValue="FREQ=YEARLY" />
      </Panel>
      <Panel label="disabled">
        <RecurrenceEditor start={start} defaultValue="FREQ=DAILY" disabled />
      </Panel>
    </div>
  );
}
