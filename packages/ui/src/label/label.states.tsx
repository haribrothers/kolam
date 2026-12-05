import type { ReactNode } from "react";
import { Label } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </section>
  );
}

/** Every state on the Label sheet: default, required, optional, disabled. */
export function LabelStates() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-4">
      <Panel label="default">
        <Label htmlFor="states-name">Display name</Label>
      </Panel>
      <Panel label="required">
        <Label htmlFor="states-email" required>
          Work email
        </Label>
      </Panel>
      <Panel label="optional">
        <Label htmlFor="states-company" optional>
          Company
        </Label>
      </Panel>
      <Panel label="disabled">
        <Label htmlFor="states-team" disabled>
          Team ID
        </Label>
      </Panel>
    </div>
  );
}
