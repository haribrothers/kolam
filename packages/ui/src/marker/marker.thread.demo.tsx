"use client";

import { useEffect, useState } from "react";
import { SummaryIcon } from "../../demo/icons";
import { Button } from "../button";
import { Marker } from ".";

export function MarkerThreadDemo() {
  const [searching, setSearching] = useState(true);
  const [summary, setSummary] = useState(false);

  // The search finishes after a moment; the same row turns from running to done.
  useEffect(() => {
    if (!searching) return;
    const timer = setTimeout(() => setSearching(false), 2400);
    return () => clearTimeout(timer);
  }, [searching]);

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Marker
        variant="bordered"
        icon={<SummaryIcon />}
        label="Earlier messages were summarised to keep the reply fast."
        action={
          <Button variant="ghost" size="sm" onClick={() => setSummary(!summary)}>
            {summary ? "Hide summary" : "Show summary"}
          </Button>
        }
      />
      {summary ? (
        <p className="text-muted-foreground text-sm">
          Asha asked about seat limits on the Team plan and how billing changes mid-month.
        </p>
      ) : null}
      <Marker variant="separator" tone="accent" label="3 new messages" />
      <Marker
        variant="status"
        state={searching ? "running" : "done"}
        label={searching ? "Searching the docs…" : "Searched 12 pages in 2.4 s"}
      />
      <Button
        variant="outline"
        size="sm"
        className="self-center"
        disabled={searching}
        onClick={() => setSearching(true)}
      >
        Search again
      </Button>
    </div>
  );
}
