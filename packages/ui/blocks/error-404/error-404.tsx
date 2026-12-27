"use client";

import { useState } from "react";
import { Button } from "../../src/button";
import { CommandGroup, CommandItem, CommandPalette } from "../../src/command-palette";
import { EmptyState } from "../../src/empty-state";

export interface Error404Page {
  label: string;
  href: string;
}

export interface Error404Props {
  title?: string;
  description?: string;
  /** Where "Go home" leads. */
  homeHref?: string;
  /** Opens your own search. Without it "Search docs" opens a search over `pages`. */
  onSearch?: () => void;
  /** The pages its own search finds. */
  pages?: Error404Page[];
  /** Opens a page picked in its own search, such as with your router. */
  onOpenPage?: (href: string) => void;
  className?: string;
}

// Sample pages of a fictional product. Replace them with your own, or pass `pages`.
const samplePages: Error404Page[] = [
  { label: "Getting started", href: "/docs" },
  { label: "Build a dashboard", href: "/docs/dashboards" },
  { label: "Invite your team", href: "/docs/team" },
  { label: "Billing and invoices", href: "/docs/billing" },
];

/**
 * A page that wasn't found, with a kolam loop for the zero, a way home and a search. Its file works
 * as `app/not-found.tsx` as it is. It is as tall as the window, or as `--page-height` when you set
 * it around the block.
 */
export function Error404({
  title = "This page wandered off",
  description = "The link may be old, or the page was moved. Check the address, or start from home.",
  homeHref = "/",
  onSearch,
  pages = samplePages,
  onOpenPage = (href) => window.location.assign(href),
  className,
}: Error404Props) {
  const [searching, setSearching] = useState(false);
  return (
    <div
      data-slot="error-404"
      className={`flex min-h-(--page-height,100svh) items-center justify-center bg-background p-4 text-foreground ${className ?? ""}`}
    >
      <EmptyState
        variant="error"
        art={<Digits />}
        title={title}
        headingLevel={1}
        description={description}
        action={<Button render={<a href={homeHref} />}>Go home</Button>}
        className="px-0! [&_[data-slot=empty-state-description]]:leading-6 [&_[data-slot=empty-state-title]]:text-lg"
      >
        <Button variant="outline" onClick={onSearch ?? (() => setSearching(true))}>
          Search docs
        </Button>
      </EmptyState>
      {onSearch ? null : (
        <CommandPalette
          open={searching}
          onOpenChange={setSearching}
          aria-label="Search docs"
          placeholder="Search docs"
        >
          <CommandGroup heading="Docs">
            {pages.map(({ label, href }) => (
              <CommandItem key={href} onSelect={() => onOpenPage(href)}>
                {label}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandPalette>
      )}
    </div>
  );
}

export default Error404;

/** 404, its zero a kolam loop around one dot that hasn't quite closed. */
function Digits() {
  return (
    <div role="img" aria-label="404" dir="ltr" className="display-xl flex items-center gap-3">
      <span aria-hidden="true">4</span>
      <svg viewBox="0 0 32 32" aria-hidden="true" className="size-13 overflow-visible">
        <circle cx="16" cy="16" r="1.8" className="fill-foreground" />
        <path
          d="M16 3Q29 3 29 16Q29 29 16 29Q3 29 3 16Q3 3 16 3"
          pathLength={100}
          className="fill-none stroke-accent [stroke-dasharray:78_4_4_14] [stroke-linecap:round] [stroke-width:2.2]"
        />
      </svg>
      <span aria-hidden="true">4</span>
    </div>
  );
}
