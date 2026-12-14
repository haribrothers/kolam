"use client";

import { useState } from "react";
import { Collapsible, CollapsibleContent, type CollapsibleProps, CollapsibleTrigger } from ".";

const repos = ["kolam/ui", "kolam/motion", "kolam/cli"];

export function CollapsibleDemo(preview: Partial<CollapsibleProps>) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex max-w-xs flex-col gap-8">
      <Collapsible open={open} onOpenChange={setOpen} {...preview}>
        <CollapsibleTrigger className="w-full">3 starred repos</CollapsibleTrigger>
        <CollapsibleContent className="flex flex-col gap-1.5">
          {repos.map((repo) => (
            <span
              key={repo}
              className="code-sm rounded-badge border border-border bg-surface px-2 py-1 text-foreground"
            >
              {repo}
            </span>
          ))}
        </CollapsibleContent>
      </Collapsible>
      <p className="caption text-muted-foreground" aria-live="polite">
        {open ? "Showing starred repos" : "Starred repos hidden"}
      </p>
      <Collapsible>
        <div className="flex items-center justify-between gap-2">
          <span aria-hidden="true" className="font-medium text-sm">
            Show advanced
          </span>
          <CollapsibleTrigger aria-label="Show advanced" className="w-control px-0" />
        </div>
        <CollapsibleContent className="text-muted-foreground text-sm">
          Cache size, request timeout and retry count.
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
