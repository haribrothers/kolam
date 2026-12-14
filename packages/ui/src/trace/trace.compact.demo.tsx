"use client";

import { useState } from "react";
import { BookIcon, PencilIcon, SearchIcon } from "../../demo/icons";
import { Trace, type TraceStep } from ".";

const steps: TraceStep[] = [
  {
    id: "search",
    icon: <SearchIcon />,
    title: "Searched the docs",
    description: "seat limits",
    duration: "1.2 s",
    status: "done",
    input: { query: "seat limits", limit: 5 },
    output: '{ "pages": ["Plans", "Team seats", "Billing FAQ"] }',
  },
  { id: "read", icon: <BookIcon />, title: "Read 3 pages", duration: "0.8 s", status: "done" },
  {
    id: "write",
    icon: <PencilIcon />,
    title: "Wrote the answer",
    duration: "2.3 s",
    status: "done",
  },
];

export function TraceCompactDemo() {
  const [open, setOpen] = useState<string[]>([]);
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <Trace
        variant="compact"
        aria-label="How this answer was made"
        steps={steps}
        open={open}
        onOpenChange={setOpen}
      />
      <p className="caption text-muted-foreground">
        {open.length === 0 ? "No steps open" : `Open: ${open.join(", ")}`}
      </p>
    </div>
  );
}
