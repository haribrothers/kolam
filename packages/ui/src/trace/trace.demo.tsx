"use client";

import { BookIcon, PencilIcon, SearchIcon, ToolIcon } from "../../demo/icons";
import { Trace, type TraceProps, type TraceStep } from ".";

const steps: TraceStep[] = [
  {
    id: "search",
    icon: <SearchIcon />,
    title: "Searched the docs",
    description: "seat limits",
    duration: "1.2 s",
    status: "done",
    input: { query: "seat limits", limit: 5 },
    output: "3 pages: Plans, Team seats, Billing FAQ",
  },
  {
    id: "read",
    icon: <BookIcon />,
    title: "Read 3 pages",
    duration: "0.8 s",
    status: "done",
    detail: (
      <p className="text-muted-foreground text-sm">
        Plans, Team seats and Billing FAQ, 4,200 words in all.
      </p>
    ),
  },
  { id: "write", icon: <PencilIcon />, title: "Writing the answer", status: "running" },
  { id: "check", icon: <ToolIcon />, title: "Check the answer", status: "pending" },
];

export function TraceDemo(preview: Partial<TraceProps>) {
  return (
    <div className="w-full max-w-lg">
      <Trace steps={steps} {...preview} />
    </div>
  );
}
