"use client";

import { ScrollArea, type ScrollAreaProps } from ".";

const releases = Array.from({ length: 24 }, (_, i) => `v1.${23 - i}.0`);
const tags = [
  "Inputs",
  "Overlays",
  "Navigation",
  "Data display",
  "Feedback",
  "Layout",
  "Date and time",
  "Media",
  "Charts",
  "Blocks",
  "Templates",
];

export function ScrollAreaDemo(preview: Partial<ScrollAreaProps>) {
  return (
    <div className="flex flex-wrap items-start gap-8">
      <ScrollArea
        aria-label="Releases"
        data-testid="releases"
        className="h-56 w-48 rounded-control border border-border bg-surface"
        {...preview}
      >
        <ul className="flex flex-col">
          {releases.map((release) => (
            <li key={release} className="border-border border-b px-3 py-2 text-sm last:border-b-0">
              {release}
            </li>
          ))}
        </ul>
      </ScrollArea>
      <ScrollArea
        orientation="horizontal"
        aria-label="Categories"
        data-testid="categories"
        className="w-72 rounded-control border border-border bg-surface"
      >
        <div className="flex w-max gap-2 p-3">
          {tags.map((tag) => (
            <span key={tag} className="rounded-badge bg-muted px-2 py-1 text-foreground text-sm">
              {tag}
            </span>
          ))}
        </div>
      </ScrollArea>
      <ScrollArea
        orientation="both"
        aria-label="Seating plan"
        className="size-56 rounded-control border border-border bg-surface"
      >
        <div className="grid w-max grid-cols-[repeat(8,--spacing(14))] gap-2 p-3">
          {Array.from({ length: 64 }, (_, i) => (
            <span
              key={i}
              className="flex size-14 items-center justify-center rounded-badge bg-muted text-foreground text-sm"
            >
              {i + 1}
            </span>
          ))}
        </div>
      </ScrollArea>
      <ScrollArea
        data-testid="short"
        aria-label="Short note"
        className="h-24 w-48 rounded-control border border-border"
      >
        <p className="p-3 text-sm">Fits without scrolling.</p>
      </ScrollArea>
    </div>
  );
}
