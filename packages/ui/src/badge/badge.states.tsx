import type { ReactNode } from "react";
import { Badge } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </section>
  );
}

/** Every state on the Badge sheet: variants, status words, dots, sizes and removable. */
export function BadgeStates() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-4">
      <Panel label="variants">
        <Badge>New</Badge>
        <Badge variant="secondary">Draft</Badge>
        <Badge variant="outline">v1.4</Badge>
        <Badge variant="accent">Beta</Badge>
        <Badge variant="info">Updated</Badge>
      </Panel>
      <Panel label="status">
        <Badge variant="success">Paid</Badge>
        <Badge variant="warning">Due soon</Badge>
        <Badge variant="danger">Overdue</Badge>
      </Panel>
      <Panel label="with dot">
        <Badge variant="success" dot>
          Live
        </Badge>
        <Badge variant="warning" dot>
          Paused
        </Badge>
      </Panel>
      <Panel label="sizes">
        <Badge size="sm" variant="secondary">
          12
        </Badge>
        <Badge size="md" variant="secondary">
          12
        </Badge>
      </Panel>
      <Panel label="removable">
        <Badge variant="secondary" onRemove={() => {}}>
          react
        </Badge>
        <Badge variant="outline" onRemove={() => {}}>
          design
        </Badge>
      </Panel>
    </div>
  );
}
