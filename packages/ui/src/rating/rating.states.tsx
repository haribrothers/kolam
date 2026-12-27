import type { ReactNode } from "react";
import { Rating } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </section>
  );
}

/** Every state on the Rating sheet: default, hover preview, half, read-only and disabled. */
export function RatingStates() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-4">
      <Panel label="default">
        <Rating label="Rate this course" defaultValue={3} />
      </Panel>
      <Panel label="hover preview">
        <Rating label="Rate this course" defaultValue={3} data-state-hover="4" />
      </Panel>
      <Panel label="half">
        <Rating label="Rate this course" allowHalf defaultValue={2.5} />
      </Panel>
      <Panel label="read-only">
        <Rating label="Average" readOnly value={4.5} />
      </Panel>
      <Panel label="disabled">
        <Rating label="Closed for reviews" disabled defaultValue={4} />
      </Panel>
      <Panel label="focus">
        <Rating label="Rate this course" defaultValue={3} data-state-focus="" />
      </Panel>
    </div>
  );
}
