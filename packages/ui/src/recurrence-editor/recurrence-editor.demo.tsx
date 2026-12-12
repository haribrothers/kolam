"use client";

import { useState } from "react";
import { Temporal } from "temporal-polyfill";
import { RecurrenceEditor, type RecurrenceEditorProps } from ".";

const start = Temporal.PlainDate.from("2026-11-30");

export function RecurrenceEditorDemo(preview: Partial<RecurrenceEditorProps>) {
  const [rule, setRule] = useState("FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;COUNT=10");
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="font-medium text-sm">Stand-up</h2>
        <RecurrenceEditor
          aria-label="Stand-up repeats"
          start={start}
          value={rule}
          onValueChange={setRule}
          {...preview}
        />
        <code className="text-muted-foreground text-xs">{rule}</code>
      </div>
      <div className="flex flex-col gap-2">
        <h2 className="font-medium text-sm">Team review</h2>
        <RecurrenceEditor
          aria-label="Team review repeats"
          start={start}
          variant="advanced"
          defaultValue="FREQ=MONTHLY;BYDAY=-1MO"
        />
      </div>
    </div>
  );
}
