"use client";

import { ArcInput } from ".";

/** A welcome screen asking for a name, the field bowing over the greeting. */
export function ArcInputDemo() {
  return (
    <div className="flex w-[26rem] max-w-full flex-col items-center gap-5 rounded-card border border-border bg-surface px-6 py-8 text-center">
      <div className="flex flex-col gap-1">
        <p className="m-0 font-display text-2xl text-foreground">Welcome in</p>
        <p className="m-0 text-muted-foreground text-sm">What should we call you?</p>
      </div>
      <ArcInput placeholder="Type your name" autoComplete="name" data-testid="arc-input" />
    </div>
  );
}
