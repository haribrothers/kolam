"use client";

import { useState } from "react";
import { HoldToConfirm } from ".";

export function HoldToConfirmDemo() {
  const [archived, setArchived] = useState(0);
  return (
    <div className="flex w-80 flex-col items-center gap-3 rounded-card border border-border bg-surface p-6">
      <p className="font-medium text-foreground text-sm">Saffron Cafe · Autumn menu</p>
      <HoldToConfirm doneLabel="Archived" onConfirm={() => setArchived((count) => count + 1)}>
        Hold to archive
      </HoldToConfirm>
      <p className="m-0 min-h-5 text-muted-foreground text-sm" aria-live="polite">
        {archived > 0 ? "Menu archived" : ""}
      </p>
    </div>
  );
}
