"use client";

import { SecretReveal } from ".";

/** A developer settings card with a live key to show, hide and copy. */
export function SecretRevealDemo() {
  return (
    <div className="flex w-96 flex-col gap-4 rounded-card border border-border bg-surface p-5">
      <div className="flex flex-col gap-1">
        <p className="m-0 font-medium text-foreground">Live key</p>
        <p className="m-0 text-muted-foreground text-sm">Keep it on your server. Never share it.</p>
      </div>
      <SecretReveal value="sk_live_51Kx7Qm2NcR8vT4pLw9" data-testid="secret-reveal" />
    </div>
  );
}
