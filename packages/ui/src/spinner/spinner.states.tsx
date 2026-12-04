import type { ReactNode } from "react";
import { Spinner } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-4">{children}</div>
    </section>
  );
}

/** Every state on the Spinner sheet: sizes, inside a button, with a label and on inverse. */
export function SpinnerStates() {
  return (
    <div className="grid max-w-3xl grid-cols-4 gap-4">
      <Panel label="sizes">
        <Spinner size="sm" delay={0} />
        <Spinner size="md" delay={0} />
        <Spinner size="lg" delay={0} />
      </Panel>
      <Panel label="in a button">
        <span className="inline-flex h-control items-center gap-2 rounded-control bg-primary px-4 font-medium text-primary-foreground text-sm">
          <Spinner size="sm" delay={0} label="Saving" className="text-current" />
          <span aria-hidden="true">Saving</span>
        </span>
      </Panel>
      <Panel label="with label">
        <Spinner delay={0} label="Loading members…" showLabel />
      </Panel>
      <Panel label="on inverse">
        <span className="inline-flex size-10 items-center justify-center rounded-control bg-primary">
          <Spinner delay={0} className="text-primary-foreground" />
        </span>
      </Panel>
    </div>
  );
}
