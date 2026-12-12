"use client";

import { useState } from "react";
import { Button } from "../button";
import { Spinner, type SpinnerProps } from ".";

/** Loads for `ms`, showing the spinner while it waits. */
function LoadButton({ label, ms, testId }: { label: string; ms: number; testId: string }) {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <div className="flex items-center gap-3" data-testid={testId}>
      <Button
        variant="outline"
        onClick={() => {
          setDone(false);
          setLoading(true);
          setTimeout(() => {
            setLoading(false);
            setDone(true);
          }, ms);
        }}
      >
        {label}
      </Button>
      {loading ? <Spinner label="Loading members…" showLabel /> : null}
      {done ? <span className="text-muted-foreground text-sm">Members loaded</span> : null}
    </div>
  );
}

export function SpinnerDemo(preview: Partial<SpinnerProps>) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4" data-testid="spinner-sizes">
        <Spinner size="sm" delay={0} label="Loading small" />
        <Spinner size="md" delay={0} label="Loading medium" />
        <Spinner size="lg" delay={0} label="Loading large" />
      </div>
      <div className="flex items-center gap-4">
        <Spinner
          delay={0}
          label="Loading members…"
          data-testid="spinner-hidden-label"
          {...preview}
        />
        <Spinner delay={0} label="Loading invoices…" showLabel />
      </div>
      <LoadButton label="Load members" ms={1500} testId="slow-load" />
      <LoadButton label="Load cached members" ms={100} testId="fast-load" />
    </div>
  );
}
