"use client";

import { PulliLoader } from ".";

/** Themes loading in a card: a row of pulli dots beside the words, and the grid on its own. */
export function PulliLoaderDemo() {
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex w-72 items-center gap-3 rounded-card border border-border bg-surface p-4">
        <PulliLoader label="Loading themes" data-testid="pulli-loader" />
        <span className="font-medium text-foreground text-sm" aria-hidden="true">
          Loading themes…
        </span>
      </div>
      <PulliLoader layout="grid" dots={3} delay={0} label="Loading the preview" />
    </div>
  );
}
