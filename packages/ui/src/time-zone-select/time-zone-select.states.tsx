"use client";

import { type ReactNode, useState } from "react";
import { TimeZoneSelect } from ".";

function Panel({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <section
      className={
        wide
          ? "col-span-2 flex flex-col gap-3 rounded-card border border-border p-4"
          : "flex flex-col gap-3 rounded-card border border-border p-4"
      }
    >
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

/** Renders the open popup inside the panel, so it takes the panel's look and shows in captures. */
function Inline({ children }: { children: (container: HTMLElement) => ReactNode }) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <div className="relative min-h-48">
      {container ? children(container) : null}
      <div ref={setContainer} />
    </div>
  );
}

/** Every state on the Time zone select sheet: closed and searching, plus sizes and disabled. */
export function TimeZoneSelectStates() {
  return (
    <div className="grid max-w-5xl grid-cols-4 gap-4">
      <Panel label="closed" wide>
        <TimeZoneSelect aria-label="Time zone" defaultValue="Asia/Kolkata" />
      </Panel>
      <Panel label="searching" wide>
        <Inline>
          {(container) => (
            <TimeZoneSelect
              aria-label="Time zone"
              defaultValue="Asia/Kolkata"
              defaultInputValue="kol"
              defaultOpen
              container={container}
            />
          )}
        </Inline>
      </Panel>
      <Panel label="focused">
        <TimeZoneSelect aria-label="Time zone" defaultValue="Asia/Tokyo" data-state-focus="" />
      </Panel>
      <Panel label="empty">
        <TimeZoneSelect aria-label="Time zone" />
      </Panel>
      <Panel label="invalid">
        <TimeZoneSelect aria-label="Time zone" invalid />
      </Panel>
      <Panel label="disabled">
        <TimeZoneSelect aria-label="Time zone" defaultValue="Asia/Kolkata" disabled />
      </Panel>
      <Panel label="sizes" wide>
        <TimeZoneSelect aria-label="Small" size="sm" defaultValue="Asia/Kolkata" />
        <TimeZoneSelect aria-label="Medium" defaultValue="Asia/Kolkata" />
        <TimeZoneSelect aria-label="Large" size="lg" defaultValue="Asia/Kolkata" />
      </Panel>
    </div>
  );
}
