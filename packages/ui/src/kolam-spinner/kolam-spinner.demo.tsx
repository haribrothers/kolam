"use client";

import { useState } from "react";
import { Button } from "../button";
import { KolamSpinner } from ".";

/** Publishes for `ms`, showing the spinner while it waits. */
function PublishButton({ label, ms, testId }: { label: string; ms: number; testId: string }) {
  const [publishing, setPublishing] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <div className="flex min-h-10 items-center gap-3" data-testid={testId}>
      <Button
        variant="outline"
        onClick={() => {
          setDone(false);
          setPublishing(true);
          setTimeout(() => {
            setPublishing(false);
            setDone(true);
          }, ms);
        }}
      >
        {label}
      </Button>
      {publishing ? <KolamSpinner size={24} label="Publishing theme" /> : null}
      {done ? <span className="text-muted-foreground text-sm">Theme published</span> : null}
    </div>
  );
}

export function KolamSpinnerDemo() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex w-72 items-center gap-3 rounded-card border border-border bg-surface p-4">
        <KolamSpinner label="Publishing theme" data-testid="kolam-spinner" />
        <span className="font-medium text-foreground text-sm" aria-hidden="true">
          Publishing theme…
        </span>
      </div>
      <PublishButton label="Publish theme" ms={1500} testId="slow-publish" />
      <PublishButton label="Publish a saved theme" ms={100} testId="fast-publish" />
    </div>
  );
}
