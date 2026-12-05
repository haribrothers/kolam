import type { ReactNode } from "react";
import { Button } from "../button";
import { Alert } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** Every state on the Alert sheet: info, success, warning with an action, danger with dismiss. */
export function AlertStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="info">
        <Alert variant="info" title="New version available">
          Kolam 1.4 adds the Gantt chart.
        </Alert>
      </Panel>
      <Panel label="success">
        <Alert variant="success" title="Theme published">
          Your team will see it next time they open Studio.
        </Alert>
      </Panel>
      <Panel label="warning">
        <Alert
          variant="warning"
          title="2 seats left"
          action={
            <Button size="sm" variant="outline">
              Manage seats
            </Button>
          }
        >
          Your Team licence covers 10 people.
        </Alert>
      </Panel>
      <Panel label="danger">
        <Alert variant="danger" title="Payment failed" onDismiss={() => {}}>
          Check the card details and try again.
        </Alert>
      </Panel>
      <Panel label="accent">
        <Alert variant="accent" title="Try the theme editor">
          Change colours, radius and type in one place.
        </Alert>
      </Panel>
    </div>
  );
}
