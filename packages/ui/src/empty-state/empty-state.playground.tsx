"use client";

import { PlusIcon } from "../../demo/icons";
import { Button } from "../button";
import { EmptyState, type EmptyStateProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = {
  title: "No invoices yet",
  description: "Create one, or import from a spreadsheet.",
};

/** One EmptyState with exactly the props the docs preview sets. */
export function EmptyStatePlayground(props: Partial<EmptyStateProps>) {
  return (
    <section aria-label="Invoices" className="w-full max-w-md rounded-card border border-border">
      <EmptyState
        title="No invoices yet"
        description="Create one, or import from a spreadsheet."
        action={<Button startIcon={<PlusIcon />}>New invoice</Button>}
        {...props}
      />
    </section>
  );
}
