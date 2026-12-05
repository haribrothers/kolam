import type { ReactNode } from "react";
import { Progress } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col items-stretch justify-center gap-3">{children}</div>
    </section>
  );
}

/** Every state on the Progress sheet: with a label, complete, indeterminate, circular, sizes. */
export function ProgressStates() {
  return (
    <div className="grid max-w-5xl grid-cols-4 gap-4">
      <Panel label="with label">
        <Progress value={64} label="Uploading" />
      </Panel>
      <Panel label="complete">
        <Progress value={100} label="Uploaded" />
      </Panel>
      <Panel label="indeterminate">
        <Progress label="Preparing export…" />
      </Panel>
      <Panel label="circular">
        <div className="flex items-center justify-center gap-4">
          <Progress variant="circular" value={70} label="Syncing" size="lg" />
          <Progress variant="circular" label="Loading" size="lg" />
        </div>
      </Panel>
      <Panel label="sizes">
        <Progress value={40} size="sm" aria-label="Small" />
        <Progress value={40} size="md" aria-label="Medium" />
        <Progress value={40} size="lg" aria-label="Large" />
      </Panel>
      <Panel label="steps">
        <Progress value={50} segments={4} label="Step 2 of 4" />
      </Panel>
    </div>
  );
}
