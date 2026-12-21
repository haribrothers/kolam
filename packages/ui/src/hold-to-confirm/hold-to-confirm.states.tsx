import type { ReactNode } from "react";
import { HoldToConfirm } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </section>
  );
}

/** Hold to confirm at rest, in each tone and button, and disabled. */
export function HoldToConfirmStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="primary fill, outline">
        <HoldToConfirm>Hold to archive</HoldToConfirm>
      </Panel>
      <Panel label="danger fill">
        <HoldToConfirm tone="danger">Hold to remove</HoldToConfirm>
      </Panel>
      <Panel label="secondary and ghost">
        <HoldToConfirm variant="secondary">Hold to send</HoldToConfirm>
        <HoldToConfirm variant="ghost">Hold to leave</HoldToConfirm>
      </Panel>
      <Panel label="disabled">
        <HoldToConfirm disabled>Hold to archive</HoldToConfirm>
      </Panel>
    </div>
  );
}
