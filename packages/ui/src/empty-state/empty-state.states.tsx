import type { ReactNode } from "react";
import { PlusIcon } from "../../demo/icons";
import { Button } from "../button";
import { EmptyState } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** Every state on the Empty state sheet: first use, no results, error and no access. */
export function EmptyStateStates() {
  return (
    <div className="grid max-w-5xl grid-cols-4 gap-4">
      <Panel label="first use">
        <EmptyState
          title="No invoices yet"
          description="Create one, or import from a spreadsheet."
          action={<Button startIcon={<PlusIcon />}>New invoice</Button>}
        />
      </Panel>
      <Panel label="no results">
        <EmptyState
          variant="no-results"
          title={'No matches for "zebra"'}
          description="Try fewer filters or another word."
          action={<Button variant="outline">Clear filters</Button>}
        />
      </Panel>
      <Panel label="error">
        <EmptyState
          variant="error"
          title="Couldn't load members"
          description="Check your connection and try again."
          action={<Button variant="outline">Retry</Button>}
        />
      </Panel>
      <Panel label="no access">
        <EmptyState
          variant="no-access"
          title="Only owners can see billing"
          description="Ask Asha Kumar for access."
        />
      </Panel>
    </div>
  );
}
