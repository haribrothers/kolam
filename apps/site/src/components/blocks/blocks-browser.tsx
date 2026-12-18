"use client";

import { Button } from "@internal/ui/components/button";
import { EmptyState } from "@internal/ui/components/empty-state";
import { Icon } from "@internal/ui/components/icon";
import { InputGroup } from "@internal/ui/components/input-group";
import { Select, SelectItem } from "@internal/ui/components/select";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import {
  type BlockCategory,
  type BlockSort,
  blockCountLabel,
  blockSearchParams,
  blockSort,
  blockSorts,
  countBlocks,
  searchBlocks,
  sortCategories,
} from "@/lib/blocks";
import { BlockGrid, CategoryGrid } from "./category-grid";

interface Found {
  query: string;
  sort: BlockSort;
}

const read = (search: { get(name: string): string | null }): Found => ({
  query: search.get("q") ?? "",
  sort: blockSort(search.get("sort")),
});

/** Whether a key pressed there types something, so a shortcut must leave it alone. */
const isField = (target: EventTarget | null) =>
  target instanceof Element &&
  target.closest("input, textarea, select, [contenteditable=true], [role=dialog]") !== null;

/**
 * The search and the order, kept in `?q=` and `?sort=` so a shared address shows the same blocks.
 * What is typed shows at once and goes into the address after it; a link to the gallery, or Back,
 * changes it from there.
 */
function useFound(): [Found, (change: Partial<Found>) => void] {
  const search = useSearchParams();
  const pathname = usePathname();
  const [found, setFound] = useState(() => read(search));
  useEffect(() => {
    // The browser's own address: the one React has may be a key press behind.
    const next = read(new URLSearchParams(window.location.search));
    setFound((current) =>
      current.query.trim() === next.query && current.sort === next.sort ? current : next,
    );
  }, [search]);
  return [
    found,
    (change) => {
      const next = { ...found, ...change };
      setFound(next);
      const query = blockSearchParams(next.query, next.sort);
      window.history.replaceState(null, "", query ? `${pathname}?${query}` : pathname);
    },
  ];
}

function Gallery({
  categories,
  found: { query, sort },
  onChange,
}: {
  categories: readonly BlockCategory[];
  found: Found;
  onChange?: (change: Partial<Found>) => void;
}) {
  const field = useRef<HTMLDivElement>(null);
  const focusField = () => field.current?.querySelector("input")?.focus();
  const searching = query.trim() !== "";
  const total = countBlocks(categories);
  const blocks = searching ? searchBlocks(categories, query, sort) : [];

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isField(event.target)) return;
      event.preventDefault();
      field.current?.querySelector("input")?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <div ref={field} className="min-w-0 flex-1 basis-60 sm:max-w-80">
          <InputGroup
            type="search"
            aria-label="Search blocks"
            aria-keyshortcuts="/"
            placeholder={`Search ${blockCountLabel(total)}`}
            value={query}
            onChange={(event) => onChange?.({ query: event.target.value })}
            onKeyDown={(event) => {
              if (event.key !== "Escape" || event.nativeEvent.isComposing || query === "") return;
              event.preventDefault();
              onChange?.({ query: "" });
            }}
            start={<Icon name="search" />}
            end={
              query !== "" && onChange ? (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Clear the field"
                  onClick={() => {
                    onChange({ query: "" });
                    focusField();
                  }}
                >
                  <Icon name="x" />
                </Button>
              ) : undefined
            }
            // The button above stands in for the browser's own cross.
            className="[&_input::-webkit-search-cancel-button]:appearance-none"
          />
        </div>
        <div className="ms-auto flex items-center gap-3">
          <p role="status" className="text-muted-foreground text-sm tabular-nums">
            {blockCountLabel(searching ? blocks.length : total)}
          </p>
          <Select
            aria-label="Sort by"
            className="w-36"
            value={sort}
            onValueChange={(value) => onChange?.({ sort: blockSort(value) })}
          >
            {blockSorts.map(({ id, label }) => (
              <SelectItem key={id} value={id}>
                {label}
              </SelectItem>
            ))}
          </Select>
        </div>
      </div>
      {!searching ? (
        <CategoryGrid categories={sortCategories(categories, sort)} />
      ) : blocks.length > 0 ? (
        <BlockGrid blocks={blocks} />
      ) : (
        <EmptyState
          variant="no-results"
          title={`No results for “${query.trim()}”`}
          description="Try another word, such as the kind of section you need."
          action={
            <Button
              variant="outline"
              onClick={() => {
                onChange?.({ query: "" });
                focusField();
              }}
            >
              Clear search
            </Button>
          }
        />
      )}
    </div>
  );
}

function GalleryFromUrl({ categories }: { categories: readonly BlockCategory[] }) {
  const [found, change] = useFound();
  return <Gallery categories={categories} found={found} onChange={change} />;
}

/**
 * The gallery's search and order over its cards: the categories until something is typed, then
 * the blocks whose id, title or category matches. "/" goes to the field and Esc empties it.
 */
export function BlocksBrowser({ categories }: { categories: readonly BlockCategory[] }) {
  return (
    <Suspense fallback={<Gallery categories={categories} found={{ query: "", sort: "newest" }} />}>
      <GalleryFromUrl categories={categories} />
    </Suspense>
  );
}
