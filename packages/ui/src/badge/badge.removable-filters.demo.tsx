"use client";

import { useState } from "react";
import { Button } from "../button";
import { Badge } from ".";

const all = ["Status: Overdue", "Customer: Saffron Cafe", "Issued: Last 30 days"];

export function BadgeRemovableFiltersDemo() {
  const [filters, setFilters] = useState(all);
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {/* onRemove adds a button named "Remove" plus the badge's text. */}
        {filters.map((filter) => (
          <Badge
            key={filter}
            variant="secondary"
            onRemove={() => setFilters((current) => current.filter((name) => name !== filter))}
          >
            {filter}
          </Badge>
        ))}
        {filters.length > 0 ? (
          <Button variant="link" size="sm" onClick={() => setFilters([])}>
            Clear all
          </Button>
        ) : (
          <Button variant="link" size="sm" onClick={() => setFilters(all)}>
            Restore filters
          </Button>
        )}
      </div>
      <p role="status" className="text-muted-foreground text-sm">
        {filters.length > 0
          ? `Showing 4 of 128 invoices with ${filters.length} ${filters.length === 1 ? "filter" : "filters"}`
          : "Showing all 128 invoices"}
      </p>
    </div>
  );
}
