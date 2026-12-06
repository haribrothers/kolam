"use client";

import { Badge } from "@internal/ui/components/badge";
import { EmptyState } from "@internal/ui/components/empty-state";
import { Input } from "@internal/ui/components/input";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { ToggleGroup, ToggleGroupItem } from "@internal/ui/components/toggle-group";
import { focusRing } from "@internal/ui/system/control";
import Link from "next/link";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { SearchIcon } from "@/components/site/icons";
import {
  countLabel,
  filterEntries,
  type IndexChip,
  type IndexEntry,
} from "@/lib/components/index-model";
import { type PreviewPrimitives, previewUrl } from "@/lib/components/preview-settings";
import { usePreviewSettings } from "./use-preview-settings";

export interface ComponentIndexProps {
  /** The title and intro, with the primitives switch beside them. */
  heading: ReactNode;
  entries: IndexEntry[];
  chips: IndexChip[];
}

/** A category chip: a pill, filled while it is the chosen one. */
const chipClass =
  "border border-border bg-surface px-3 font-normal aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary-hover";

const primitiveOptions = [
  { value: "base-ui", label: "Base UI" },
  { value: "radix", label: "Radix" },
];

/** The filters and the grid of live previews on the component index. */
export function ComponentIndex({ heading, entries, chips }: ComponentIndexProps) {
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const { settings, update, ready } = usePreviewSettings();

  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("category");
    if (wanted && chips.some((chip) => chip.id === wanted)) setCategory(wanted);
  }, [chips]);

  const shown = useMemo(
    () => filterEntries(entries, { category, query }),
    [entries, category, query],
  );

  const choosePrimitives = (value: string) => update({ primitives: value as PreviewPrimitives });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        {heading}
        <SegmentedControl
          aria-label="Primitives"
          size="sm"
          options={primitiveOptions}
          value={settings.primitives}
          onValueChange={choosePrimitives}
          className="shrink-0 self-start sm:self-end"
        />
      </div>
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
            <IndexCard
              key={entry.name}
              entry={entry}
              primitives={settings.primitives}
              showPreview={ready}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Card previews load a few at a time, and only once their card is near the screen: each one is a
 * page of its own, and loading dozens at once starves the browser.
 */
const previewQueue = (() => {
  const limit = 3;
  let active = 0;
  const waiting: (() => void)[] = [];
  const next = () => {
    while (active < limit && waiting.length > 0) {
      active++;
      waiting.shift()?.();
    }
  };
  return {
    /** Calls `start` when a slot is free; the returned function gives the slot back. */
    take(start: () => void): () => void {
      let state: "waiting" | "running" | "done" = "waiting";
      const run = () => {
        state = "running";
        start();
      };
      waiting.push(run);
      next();
      return () => {
        if (state === "waiting") waiting.splice(waiting.indexOf(run), 1);
        else if (state === "running") {
          active--;
          next();
        }
        state = "done";
      };
    },
  };
})();

function CardPreview({ src, title }: { src: string | undefined; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const release = useRef<(() => void) | null>(null);
  const [near, setNear] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    release.current = previewQueue.take(() => setLoading(true));
    return () => {
      release.current?.();
      release.current = null;
    };
  }, [near]);

  return (
    <div
      ref={box}
      className="relative h-36 overflow-hidden bg-background-sunken"
      aria-hidden="true"
    >
      {src && loading ? (
        <iframe
          src={src}
          title={title}
          tabIndex={-1}
          inert
          onLoad={() => {
            release.current?.();
            release.current = null;
          }}
          className="pointer-events-none absolute start-0 top-0 h-[200%] w-[200%] origin-top-left scale-50 border-0 rtl:origin-top-right"
        />
      ) : null}
    </div>
  );
}

function IndexCard({
  entry,
  primitives,
  showPreview,
}: {
  entry: IndexEntry;
  primitives: PreviewPrimitives;
  showPreview: boolean;
}) {
  const href = entry.demo ?? `/docs/components/${entry.name}`;
  const baseUiOnly = primitives === "radix" && !entry.radix;
  return (
    <li
      className="relative flex flex-col overflow-hidden rounded-card border border-border bg-surface transition-colors duration-(--duration-fast) ease-standard hover:border-input-hover"
      data-testid="component-card"
      data-name={entry.name}
    >
      <CardPreview
        src={showPreview ? previewUrl(entry.name, { primitives }) : undefined}
        title={`${entry.title} preview`}
      />
      <div className="flex min-h-12 items-center justify-between gap-2 border-border border-t px-3 py-2">
        <Link
          href={href}
          className={`rounded-badge font-medium text-foreground text-sm after:absolute after:inset-0 after:content-[''] ${focusRing}`}
        >
          {entry.title}
        </Link>
        <span className="flex flex-wrap justify-end gap-1">
          {entry.isNew ? <Badge variant="accent">New</Badge> : null}
          {entry.demo ? <Badge variant="outline">Demo</Badge> : null}
          {baseUiOnly ? <Badge variant="secondary">Base UI only</Badge> : null}
        </span>
      </div>
    </li>
  );
}
