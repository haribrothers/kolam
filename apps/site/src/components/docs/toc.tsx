"use client";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@internal/ui/components/collapsible";
import { focusRing, touchTarget } from "@internal/ui/system/control";
import { AnchorProvider, TOCItem, type TOCItemType, useActiveAnchors } from "fumadocs-core/toc";
import type { ReactNode } from "react";

/** Tracks which heading is in view, for every outline on the page. */
export function TocProvider({ toc, children }: { toc: TOCItemType[]; children: ReactNode }) {
  return (
    <AnchorProvider toc={toc} single>
      {children}
    </AnchorProvider>
  );
}

function OutlineItem({ item }: { item: TOCItemType }) {
  // Read from the shared anchor store. TOCItem's onActiveChange runs while it renders, so setting
  // state from it updates this component mid-render, which React reports as an error.
  const active = useActiveAnchors().includes(item.url.slice(1));
  return (
    <li>
      <TOCItem
        href={item.url}
        aria-current={active ? "location" : undefined}
        className={[
          "-ms-px flex min-h-7 items-center border-transparent border-s-2 py-1 text-muted-foreground text-sm transition-colors duration-(--duration-fast) ease-standard",
          "hover:text-foreground data-[active=true]:border-foreground data-[active=true]:font-medium data-[active=true]:text-foreground",
          item.depth > 2 ? "ps-6" : "ps-3",
          focusRing,
          touchTarget,
        ].join(" ")}
      >
        {item.title}
      </TOCItem>
    </li>
  );
}

function OutlineList({ toc }: { toc: TOCItemType[] }) {
  return (
    <ul className="flex flex-col border-border border-s">
      {toc.map((item) => (
        <OutlineItem key={item.url} item={item} />
      ))}
    </ul>
  );
}

/** "On this page" beside the content: the heading in view is highlighted. */
export function Toc({ toc }: { toc: TOCItemType[] }) {
  if (toc.length === 0) return null;
  return (
    <nav aria-labelledby="toc-heading" className="flex flex-col gap-3">
      <p id="toc-heading" className="font-medium text-foreground text-sm">
        On this page
      </p>
      <OutlineList toc={toc} />
    </nav>
  );
}

/** "On this page" above the content on narrow screens, closed until opened. */
export function TocCollapsible({ toc }: { toc: TOCItemType[] }) {
  if (toc.length === 0) return null;
  return (
    <nav aria-label="On this page">
      <Collapsible className="rounded-card border border-border px-3 py-1">
        <CollapsibleTrigger className="w-full justify-between">On this page</CollapsibleTrigger>
        <CollapsibleContent>
          <div className="pt-1 pb-3">
            <OutlineList toc={toc} />
          </div>
        </CollapsibleContent>
      </Collapsible>
    </nav>
  );
}
