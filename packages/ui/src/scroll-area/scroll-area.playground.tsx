"use client";

import { ScrollArea, type ScrollAreaProps } from ".";

const releases = Array.from({ length: 24 }, (_, i) => `v1.${23 - i}.0`);

/** One ScrollArea with exactly the props the docs preview sets. */
export function ScrollAreaPlayground(props: Partial<ScrollAreaProps>) {
  return (
    <ScrollArea
      aria-label="Releases"
      className="h-56 w-48 rounded-control border border-border bg-surface"
      {...props}
    >
      <ul className="flex flex-col">
        {releases.map((release) => (
          <li key={release} className="border-border border-b px-3 py-2 text-sm last:border-b-0">
            {release}
          </li>
        ))}
      </ul>
    </ScrollArea>
  );
}
