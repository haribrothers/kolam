import type { ReactNode } from "react";
import { NumberTicker } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-card border border-border bg-surface p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** The Number ticker at rest: a count, a price, a percentage and a large stat. */
export function NumberTickerStates() {
  return (
    <div className="grid max-w-4xl grid-cols-4 gap-4">
      <Panel label="count">
        <NumberTicker value={1284} className="font-semibold text-2xl text-foreground" />
      </Panel>
      <Panel label="currency">
        <NumberTicker
          value={4999}
          locale="en-IN"
          format={{ style: "currency", currency: "INR", maximumFractionDigits: 0 }}
          className="font-semibold text-2xl text-foreground"
        />
      </Panel>
      <Panel label="percent">
        <NumberTicker
          value={0.873}
          locale="en-US"
          format={{ style: "percent", maximumFractionDigits: 1 }}
          className="font-semibold text-2xl text-foreground"
        />
      </Panel>
      <Panel label="large stat">
        <NumberTicker
          value={98240}
          locale="en-US"
          className="font-semibold text-4xl text-foreground"
        />
      </Panel>
    </div>
  );
}
