"use client";

import { type ReactNode, useRef, useState } from "react";
import { Badge } from "../../src/badge";
import { Button } from "../../src/button";
import { EmptyState } from "../../src/empty-state";
import { Icon } from "../../src/icon";
import { InputGroup } from "../../src/input-group";
import { lumen } from "./sample-data";

export interface Empty02Props {
  /** What was searched for. Without it the block shows its sample content. */
  query?: string;
  /** Called with the text as it is typed, and with the suggestion when it is picked. */
  onQueryChange?: (query: string) => void;
  /** A spelling that has results. Leave it out for no "Did you mean". */
  suggestion?: string;
  /** The filters that narrow the search, each on a chip that removes it. */
  filters?: string[];
  /** Called with the filters left after one is removed by its chip. */
  onFiltersChange?: (filters: string[]) => void;
  /** Called when "Clear filters" removes them all. */
  onClearFilters?: () => void;
  /** The title's heading level, to fit the page around it. */
  headingLevel?: 1 | 2 | 3 | 4;
  className?: string;
}

/** A value the block changes itself, which starts again when the one it is given changes. */
function useFollowed<T extends string | string[]>(given: T) {
  const [own, setOwn] = useState(given);
  const [seen, setSeen] = useState(given);
  if (String(given) !== String(seen)) {
    setSeen(given);
    setOwn(given);
  }
  return [own, setOwn] as const;
}

const words = ["two", "three", "four", "five", "six", "seven", "eight", "nine"];
/** "the filter", "the two filters", "the 12 filters". */
export const filtersInWords = (count: number) =>
  count === 1 ? "the filter" : `the ${words[count - 2] ?? count} filters`;

/**
 * A search with no results: the search field and the filters that are on, what wasn't found, a
 * likely spelling and a way to drop the filters. On its own it shows sample content; give it a
 * `query` and it shows only what you pass.
 */
export function Empty02({
  className,
  headingLevel = 2,
  onQueryChange,
  onFiltersChange,
  onClearFilters,
  ...props
}: Empty02Props) {
  const given = props.query === undefined ? { ...lumen, ...props, query: lumen.query } : props;
  const { suggestion } = given;
  const [query, setQuery] = useFollowed(given.query ?? "");
  const [filters, setFilters] = useFollowed(given.filters ?? []);
  const field = useRef<HTMLInputElement>(null);

  const search = (next: string) => {
    setQuery(next);
    onQueryChange?.(next);
  };
  const remove = (filter: string) => {
    const left = filters.filter((other) => other !== filter);
    setFilters(left);
    onFiltersChange?.(left);
    // The pressed button is gone, so the keyboard goes on from the field.
    field.current?.focus();
  };
  const clear = () => {
    setFilters([]);
    onClearFilters?.();
    field.current?.focus();
  };
  const suggested = suggestion && suggestion !== query ? suggestion : undefined;

  return (
    <div
      data-slot="empty-02"
      className={`flex min-h-100 flex-col items-center justify-center bg-background p-4 text-foreground ${className ?? ""}`}
    >
      <div className="flex w-full max-w-85 flex-col items-center gap-3">
        <InputGroup
          ref={field}
          type="search"
          aria-label="Search"
          value={query}
          onChange={(event) => search(event.target.value)}
          start={<Icon name="search" />}
        />
        {filters.length > 0 ? (
          <ul aria-label="Filters" className="flex flex-wrap justify-center gap-2">
            {filters.map((filter) => (
              <li key={filter} className="flex">
                <Badge variant="secondary" className="h-7! px-2.5!" onRemove={() => remove(filter)}>
                  {filter}
                </Badge>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <EmptyState
        variant="no-results"
        art={<NothingFound />}
        title={query.trim() ? `No results for “${query.trim()}”` : "No results"}
        headingLevel={headingLevel}
        description={hint(suggested, filters.length, search)}
        action={
          filters.length > 0 ? (
            <Button variant="outline" onClick={clear}>
              Clear filters
            </Button>
          ) : undefined
        }
        className="pb-2! px-0! [&_[data-slot=empty-state-description]]:leading-6 [&_[data-slot=empty-state-title]]:text-lg"
      />
    </div>
  );
}

/** What to try next, or nothing when there is nothing to try. */
function hint(
  suggestion: string | undefined,
  filters: number,
  search: (query: string) => void,
): ReactNode {
  if (!suggestion && filters === 0) return undefined;
  return (
    <>
      {suggestion ? (
        <>
          Did you mean{" "}
          <button
            type="button"
            onClick={() => search(suggestion)}
            className="relative cursor-pointer rounded-xs font-medium text-accent-text underline underline-offset-4 outline-none focus-visible:shadow-focus-ring pointer-coarse:before:absolute pointer-coarse:before:-inset-2.5"
          >
            {suggestion}
          </button>
          ?{" "}
        </>
      ) : null}
      {filters > 0
        ? `You can ${suggestion ? "also " : ""}clear ${filtersInWords(filters)} to search everything.`
        : null}
    </>
  );
}

/** A magnifier with nothing in it. */
function NothingFound() {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      className="size-12 fill-none stroke-input [stroke-linecap:round] [stroke-width:4]"
    >
      <circle cx="21" cy="21" r="16" />
      <path d="M33 33L43 43M15 21H27" />
    </svg>
  );
}
