import type { ReactNode } from "react";
import { TextShimmer } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** The Text shimmer's still frame as a headline, in running text and on the surface. */
export function TextShimmerStates() {
  return (
    <div className="grid max-w-4xl grid-cols-3 gap-4">
      <Panel label="headline">
        <TextShimmer as="h2" className="font-semibold text-3xl">
          Ship faster
        </TextShimmer>
      </Panel>
      <Panel label="in a sentence">
        <p className="text-foreground">
          Your theme is <TextShimmer>publishing</TextShimmer> now.
        </p>
      </Panel>
      <section className="flex flex-col gap-2 rounded-card bg-surface p-4">
        <p className="caption text-muted-foreground">on the surface</p>
        <TextShimmer as="p" className="font-medium text-lg">
          Thinking…
        </TextShimmer>
      </section>
    </div>
  );
}
