"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { Temporal } from "temporal-polyfill";
import { TimePicker } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col items-start gap-3">{children}</div>
    </section>
  );
}

/** Forces the focus look on one segment, which the picker renders itself. */
function FocusedSegment({ segment, children }: { segment: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current
      ?.querySelector(`[data-slot=time-picker-${segment}]`)
      ?.setAttribute("data-state-focus", "");
  }, [segment]);
  return <div ref={ref}>{children}</div>;
}

/** Types keys into the hours segment once, to show what the picker says about them. */
function TypedHours({ keys, children }: { keys: string[]; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const hours = ref.current?.querySelector("[data-slot=time-picker-hour]");
    for (const key of keys) {
      hours?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    }
  }, [keys]);
  return <div ref={ref}>{children}</div>;
}

/** Renders the open list inside the panel, so it shows in captures. */
function Inline({ children }: { children: (container: HTMLElement) => ReactNode }) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <div className="relative min-h-60">
      {container ? children(container) : null}
      <div ref={setContainer} />
    </div>
  );
}

const nineThirty = new Temporal.PlainTime(9, 30);
const invalidKeys = ["2", "5"];

/** Every state on the Time picker sheet: 12-hour, editing minutes, 24-hour, invalid and list. */
export function TimePickerStates() {
  return (
    <div className="grid max-w-5xl grid-cols-4 gap-4">
      <Panel label="12-hour">
        <TimePicker aria-label="Start time" hourCycle={12} defaultValue={nineThirty} />
      </Panel>
      <Panel label="editing minutes">
        <FocusedSegment segment="minute">
          <TimePicker
            aria-label="Start time"
            hourCycle={12}
            defaultValue={new Temporal.PlainTime(9, 45)}
          />
        </FocusedSegment>
      </Panel>
      <Panel label="24-hour">
        <TimePicker
          aria-label="Start time"
          hourCycle={24}
          defaultValue={new Temporal.PlainTime(21, 30)}
        />
      </Panel>
      <Panel label="invalid">
        <TypedHours keys={invalidKeys}>
          <TimePicker
            aria-label="Start time"
            hourCycle={24}
            defaultValue={new Temporal.PlainTime(0, 0)}
          />
        </TypedHours>
      </Panel>
      <Panel label="list">
        <Inline>
          {(container) => (
            <TimePicker
              aria-label="Start time"
              variant="list"
              hourCycle={12}
              defaultValue={nineThirty}
              defaultOpen
              container={container}
            />
          )}
        </Inline>
      </Panel>
      <Panel label="empty">
        <TimePicker aria-label="Start time" hourCycle={12} />
      </Panel>
      <Panel label="sizes">
        <TimePicker aria-label="Small" size="sm" hourCycle={24} defaultValue={nineThirty} />
        <TimePicker aria-label="Medium" hourCycle={24} defaultValue={nineThirty} />
        <TimePicker aria-label="Large" size="lg" hourCycle={24} defaultValue={nineThirty} />
      </Panel>
      <Panel label="disabled">
        <TimePicker aria-label="Start time" hourCycle={12} defaultValue={nineThirty} disabled />
      </Panel>
    </div>
  );
}
