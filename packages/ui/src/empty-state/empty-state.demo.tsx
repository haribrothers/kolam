"use client";

import { useState } from "react";
import { PlusIcon } from "../../demo/icons";
import { Button } from "../button";
import { EmptyState, type EmptyStateProps } from ".";

export function EmptyStateDemo(preview: Partial<EmptyStateProps>) {
  const [query, setQuery] = useState("zebra");
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <section aria-label="Invoices" className="rounded-card border border-border">
        <EmptyState
          variant="first-use"
          title="No invoices yet"
          description="Create one, or import from a spreadsheet."
          action={<Button startIcon={<PlusIcon />}>New invoice</Button>}
          {...preview}
        >
          <Button variant="ghost">Import</Button>
        </EmptyState>
      </section>
      <section aria-label="Search results" className="rounded-card border border-border">
        <EmptyState
          variant="no-results"
          title={query ? `No matches for "${query}"` : "Nothing to show"}
          description="Try fewer filters or another word."
          action={
            <Button variant="outline" onClick={() => setQuery("")}>
              Clear filters
            </Button>
          }
        />
      </section>
      <section aria-label="Members" className="rounded-card border border-border">
        <EmptyState
          variant="error"
          title="Couldn't load members"
          description="Check your connection and try again."
          action={<Button variant="outline">Retry</Button>}
        />
      </section>
      <section aria-label="Billing" className="rounded-card border border-border">
        <EmptyState
          variant="no-access"
          title="Only owners can see billing"
          description="Ask Asha Kumar for access."
        />
      </section>
    </div>
  );
}
