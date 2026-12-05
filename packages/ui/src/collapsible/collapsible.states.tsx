import type { ReactNode } from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

function Repos({ open }: { open: boolean }) {
  return (
    <Collapsible defaultOpen={open}>
      <CollapsibleTrigger className="w-full">3 starred repos</CollapsibleTrigger>
      <CollapsibleContent className="flex flex-col gap-1.5">
        {["kolam/ui", "kolam/motion", "kolam/cli"].map((repo) => (
          <span
            key={repo}
            className="code-sm rounded-badge border border-border bg-surface px-2 py-1"
          >
            {repo}
          </span>
        ))}
      </CollapsibleContent>
    </Collapsible>
  );
}

/** Every state on the Collapsible sheet: closed, open, hover and focus. */
export function CollapsibleStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="closed">
        <Repos open={false} />
      </Panel>
      <Panel label="open">
        <Repos open />
      </Panel>
      <Panel label="hover">
        <Collapsible>
          <CollapsibleTrigger className="w-full" data-state-hover="">
            3 starred repos
          </CollapsibleTrigger>
          <CollapsibleContent>kolam/ui</CollapsibleContent>
        </Collapsible>
      </Panel>
      <Panel label="focus">
        <Collapsible>
          <div className="flex items-center justify-center gap-2">
            <span className="font-medium text-sm">Show advanced</span>
            <CollapsibleTrigger
              aria-label="Show advanced"
              className="w-control px-0"
              data-state-focus=""
            />
          </div>
          <CollapsibleContent>Cache size and timeouts.</CollapsibleContent>
        </Collapsible>
      </Panel>
    </div>
  );
}
