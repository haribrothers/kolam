"use client";

import { AspectRatio } from "@internal/ui/components/aspect-ratio";
import { Button } from "@internal/ui/components/button";
import { EmptyState } from "@internal/ui/components/empty-state";
import { focusRing } from "@internal/ui/system/control";
import { useEffect, useMemo, useState } from "react";
import { ArrowUpRightIcon } from "@/components/site/icons";
import {
  filterShowcase,
  type ShowcaseChip,
  type ShowcaseEntry,
  screenshotSize,
  showcaseCaption,
  showcaseChips,
  showcaseSubmitUrl,
} from "@/lib/showcase";
import { FilterChips } from "./filter-chips";
import { NewTabNote, PageHeading } from "./page-heading";

/** The button that opens the submission form on GitHub. */
function SubmitButton() {
  return (
    <Button render={<a href={showcaseSubmitUrl} target="_blank" rel="noopener" />}>
      Submit your site
      <NewTabNote />
    </Button>
  );
}

/** A site: its screenshot, its name and what it is. The whole card is one link to the site. */
function ShowcaseCard({ entry }: { entry: ShowcaseEntry }) {
  return (
    <li className="group relative flex flex-col gap-3" data-testid="showcase-entry">
      <AspectRatio
        ratio={screenshotSize.width / screenshotSize.height}
        className="rounded-card border border-border bg-background-sunken transition-colors duration-(--duration-fast) ease-standard group-hover:border-input-hover"
      >
        <img
          src={entry.image}
          alt={`Screenshot of ${entry.name}`}
          width={screenshotSize.width}
          height={screenshotSize.height}
          loading="lazy"
          decoding="async"
        />
      </AspectRatio>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <a
            href={entry.url}
            target="_blank"
            rel="noopener"
            className={`rounded-badge font-semibold text-base text-foreground after:absolute after:inset-0 after:content-[''] ${focusRing}`}
          >
            {entry.name}
            <NewTabNote />
          </a>
          <span className="text-muted-foreground text-sm">{showcaseCaption(entry)}</span>
        </div>
        <ArrowUpRightIcon className="mt-1 size-icon-sm shrink-0 text-muted-foreground" />
      </div>
    </li>
  );
}

/**
 * The showcase: approved sites by category. Every category keeps its chip; one with no sites yet
 * says so and offers the submission form. The chosen category is kept in the URL as `?category=`.
 */
export function Showcase({ entries }: { entries: ShowcaseEntry[] }) {
  const [category, setCategory] = useState<ShowcaseChip["id"]>("all");

  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("category");
    const known = showcaseChips.find((chip) => chip.id === wanted);
    if (known) setCategory(known.id);
  }, []);

  const shown = useMemo(() => filterShowcase(entries, category), [entries, category]);

  const pickCategory = (next: ShowcaseChip["id"]) => {
    setCategory(next);
    const query = next === "all" ? "" : `?category=${next}`;
    window.history.replaceState(null, "", `${window.location.pathname}${query}`);
  };

  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        title="Built with Kolam"
        lead="Products and sites people have made with Kolam UI. Each one is reviewed before it appears here."
        actions={<SubmitButton />}
      />

      <FilterChips
        label="Category"
        chips={showcaseChips}
        value={category}
        onChange={pickCategory}
      />

      <p className="sr-only" aria-live="polite">
        {shown.length === 1 ? "1 site" : `${shown.length} sites`}
      </p>
      {shown.length === 0 ? (
        <EmptyState title="No sites here yet." action={<SubmitButton />} />
      ) : (
        <ul className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((entry) => (
            <ShowcaseCard key={entry.url} entry={entry} />
          ))}
        </ul>
      )}
    </div>
  );
}
