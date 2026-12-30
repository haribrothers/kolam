"use client";

import { Button } from "@internal/ui/components/button";
import { EmptyState } from "@internal/ui/components/empty-state";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { FilterChips } from "@/components/site-pages/filter-chips";
import {
  filterTemplates,
  type TemplateFilter,
  type TemplatesCard,
  templateChips,
  templateFilter,
} from "@/lib/templates";
import { TemplateCard } from "./template-card";

/**
 * The chosen category, kept in `?category=` so a shared address shows the same templates. A link to
 * the gallery, or Back, changes it from there.
 */
function useFilter(): [TemplateFilter, (filter: TemplateFilter) => void] {
  const pathname = usePathname();
  const asked = templateFilter(useSearchParams().get("category"));
  const [filter, setFilter] = useState(asked);
  useEffect(() => setFilter(asked), [asked]);
  return [
    filter,
    (next) => {
      setFilter(next);
      window.history.replaceState(
        null,
        "",
        next === "all" ? pathname : `${pathname}?category=${next}`,
      );
    },
  ];
}

/** The starters whose repository still has the release before this one. Asks only when one is listed. */
function useStartersBehind(listed: boolean): readonly string[] {
  const [behind, setBehind] = useState<readonly string[]>([]);
  useEffect(() => {
    if (!listed) return;
    const leaving = new AbortController();
    fetch("/templates/starters.json", { signal: leaving.signal })
      .then((response) => response.json())
      .then((found: { behind: string[] }) => setBehind(found.behind))
      // Without an answer there is nothing to say.
      .catch(() => {});
    return () => leaving.abort();
  }, [listed]);
  return behind;
}

const countLabel = (count: number) => (count === 1 ? "1 template" : `${count} templates`);

function Gallery({
  cards,
  filter,
  onChange,
  behind = [],
}: {
  cards: readonly TemplatesCard[];
  filter: TemplateFilter;
  onChange?: (filter: TemplateFilter) => void;
  behind?: readonly string[];
}) {
  const chips = useRef<HTMLDivElement>(null);
  // Cards that a chip brings in fade in; the ones the page opens with are simply there.
  const [picked, setPicked] = useState(false);
  const shown = filterTemplates(cards, filter);
  const pick = (next: TemplateFilter) => {
    setPicked(true);
    onChange?.(next);
  };
  return (
    <div className="flex flex-col gap-6">
      <div ref={chips}>
        <FilterChips label="Category" chips={templateChips(cards)} value={filter} onChange={pick} />
      </div>
      <p role="status" className="sr-only">
        {picked ? countLabel(shown.length) : ""}
      </p>
      {shown.length > 0 ? (
        <ul
          data-picked={picked || undefined}
          className="group/templates grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {shown.map((card) => (
            <li
              key={card.id}
              className="flex transition-opacity duration-(--duration-base) ease-standard group-data-picked/templates:starting:opacity-0 motion-reduce:transition-none"
            >
              <TemplateCard card={card} behind={behind.includes(card.id)} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          variant="no-results"
          title="No templates match."
          description="Clear the filters to see all."
          action={
            <Button
              variant="outline"
              onClick={() => {
                pick("all");
                // The button leaves with the message, so focus goes to the chip it stands for.
                chips.current?.querySelector("button")?.focus();
              }}
            >
              Clear filters
            </Button>
          }
        />
      )}
    </div>
  );
}

function GalleryFromUrl({ cards }: { cards: readonly TemplatesCard[] }) {
  const [filter, change] = useFilter();
  const behind = useStartersBehind(cards.some((card) => card.kind === "starter"));
  return <Gallery cards={cards} filter={filter} onChange={change} behind={behind} />;
}

/** The gallery's cards, narrowed to one category by the chips above them. */
export function TemplatesBrowser({ cards }: { cards: readonly TemplatesCard[] }) {
  return (
    <Suspense fallback={<Gallery cards={cards} filter="all" />}>
      <GalleryFromUrl cards={cards} />
    </Suspense>
  );
}
