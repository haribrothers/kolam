"use client";

import { Badge } from "@internal/ui/components/badge";
import { EmptyState } from "@internal/ui/components/empty-state";
import { Input } from "@internal/ui/components/input";
import { ToggleGroup, ToggleGroupItem } from "@internal/ui/components/toggle-group";
import { focusRing } from "@internal/ui/system/control";
import Link from "next/link";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { SearchIcon } from "@/components/site/icons";
import {
  countLabel,
  filterEntries,
  type IndexChip,
  type IndexEntry,
} from "@/lib/components/index-model";
import { ComponentThumbnail } from "./thumbnails/thumbnail";

export interface ComponentIndexProps {
  /** The title and intro. */
  heading: ReactNode;
  entries: IndexEntry[];
  chips: IndexChip[];
}

/** A category chip: a pill, filled while it is the chosen one. */
const chipClass =
  "border border-border bg-surface px-3 font-normal aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary-hover";

/** The filters and the grid of component cards on the component index. */
export function ComponentIndex({ heading, entries, chips }: ComponentIndexProps) {
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("category");
    if (wanted && chips.some((chip) => chip.id === wanted)) setCategory(wanted);
  }, [chips]);

  const shown = useMemo(
    () => filterEntries(entries, { category, query }),
    [entries, category, query],
  );

  return (
    <div className="flex flex-col gap-6">
      {heading}
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-full sm:w-80">
          <Input
            type="search"
            aria-label="Filter components"
            placeholder="Filter components"
            start={<SearchIcon />}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <ToggleGroup
          type="single"
          required
          aria-label="Category"
          size="sm"
          value={category}
          onValueChange={(value) => setCategory(typeof value === "string" && value ? value : "all")}
          className="flex-wrap gap-2 border-0 bg-transparent p-0 [&>*]:rounded-full"
        >
          {chips.map((chip) => (
            <ToggleGroupItem key={chip.id} value={chip.id} className={chipClass}>
              {chip.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <p className="text-muted-foreground text-sm" aria-live="polite" data-testid="component-count">
        {countLabel(shown.length)}
      </p>

      {shown.length === 0 ? (
        <EmptyState variant="no-results" title={`No components match "${query.trim()}".`} />
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {shown.map((entry) => (
            <IndexCard key={entry.name} entry={entry} />
          ))}
        </ul>
      )}
    </div>
  );
}

/** A component's card: its drawing, which plays its one action on hover or focus, and its name. */
function IndexCard({ entry }: { entry: IndexEntry }) {
  const href = entry.demo ?? `/docs/components/${entry.name}`;
  return (
    <li
      className="relative flex flex-col overflow-hidden rounded-card border border-border bg-surface transition-colors duration-(--duration-fast) ease-standard hover:border-input-hover"
      data-testid="component-card"
      data-thumb=""
      data-name={entry.name}
    >
      <ComponentThumbnail name={entry.name} />
      <div className="flex min-h-12 flex-1 flex-col gap-1.5 border-border border-t px-3 py-3">
        <div className="flex items-center justify-between gap-2">
          <Link
            href={href}
            className={`rounded-badge font-medium text-foreground text-sm after:absolute after:inset-0 after:content-[''] ${focusRing}`}
          >
            {entry.title}
          </Link>
          <span className="flex flex-wrap justify-end gap-1">
            {entry.preview ? <Badge variant="outline">Preview</Badge> : null}
            {entry.isNew ? <Badge variant="accent">New</Badge> : null}
            {entry.demo ? <Badge variant="outline">Demo</Badge> : null}
            {entry.radix ? null : <Badge variant="secondary">Base UI only</Badge>}
          </span>
        </div>
        {entry.libraries.length > 0 ? (
          <ul aria-label="Built on" data-slot="card-libraries" className="flex flex-wrap gap-1">
            {entry.libraries.map((library) => (
              <li
                key={library}
                className="rounded-badge bg-background-sunken px-1.5 py-px text-muted-foreground text-xs"
              >
                {library}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </li>
  );
}
