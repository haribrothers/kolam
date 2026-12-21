import type { ReactNode } from "react";
import { SendFlight } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </section>
  );
}

/** The send button at rest, in its sizes, with its own labels and disabled. */
export function SendFlightStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="sm, md and lg">
        <SendFlight size="sm" />
        <SendFlight />
        <SendFlight size="lg" />
      </Panel>
      <Panel label="its own label, and disabled">
        <SendFlight preset="invite" />
        <SendFlight disabled />
      </Panel>
    </div>
  );
}
