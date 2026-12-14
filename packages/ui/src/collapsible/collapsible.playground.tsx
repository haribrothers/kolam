"use client";

import { Collapsible, CollapsibleContent, type CollapsibleProps, CollapsibleTrigger } from ".";

/** One Collapsible with exactly the props the docs preview sets. */
export function CollapsiblePlayground(props: Partial<CollapsibleProps>) {
  return (
    <div className="flex w-full max-w-xs flex-col">
      <Collapsible {...props}>
        <CollapsibleTrigger className="w-full">3 starred repos</CollapsibleTrigger>
        <CollapsibleContent className="flex flex-col gap-1.5">
          {["kolam/ui", "kolam/motion", "kolam/cli"].map((repo) => (
            <span
              key={repo}
              className="code-sm rounded-badge border border-border bg-surface px-2 py-1 text-foreground"
            >
              {repo}
            </span>
          ))}
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
