"use client";

import { HoverCard, HoverCardContent, type HoverCardProps, HoverCardTrigger } from ".";

export function AshaCard() {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-subtle font-semibold text-accent-text"
        >
          AK
        </span>
        <div className="flex flex-col">
          <span className="font-semibold">Asha Kumar</span>
          <span className="text-muted-foreground text-xs">Design lead · Acme</span>
        </div>
      </div>
      <p className="text-muted-foreground text-xs">Joined March 2025 · 4 projects</p>
    </div>
  );
}

export function HoverCardDemo(preview: Partial<HoverCardProps>) {
  return (
    <div className="flex max-w-xl flex-col gap-4 text-sm">
      <p>
        Assigned to{" "}
        <HoverCard {...preview}>
          <HoverCardTrigger href="#asha">@asha</HoverCardTrigger>
          <HoverCardContent>
            <AshaCard />
          </HoverCardContent>
        </HoverCard>{" "}
        · due Friday
      </p>
      <p>
        <a
          href="#activity"
          className="text-accent-text underline underline-offset-4 pointer-coarse:inline-flex pointer-coarse:min-h-touch-min pointer-coarse:items-center"
        >
          See all activity
        </a>
      </p>
    </div>
  );
}
