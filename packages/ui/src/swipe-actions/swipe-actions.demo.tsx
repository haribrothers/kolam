"use client";

import { useState } from "react";
import { SwipeActions } from ".";

const threads = [
  { id: "menu", from: "Saffron Cafe", subject: "Autumn menu proofs" },
  { id: "pay", from: "Peacock Pay", subject: "Your payout is on its way" },
];

export function SwipeActionsDemo() {
  const [last, setLast] = useState("");
  return (
    <div className="flex w-80 flex-col gap-2">
      <ul className="m-0 flex list-none flex-col divide-y divide-border overflow-hidden rounded-card border border-border p-0">
        {threads.map((thread) => (
          <li key={thread.id}>
            <SwipeActions
              moreLabel={`More actions for ${thread.from}`}
              actions={[
                { label: "Archive", onSelect: () => setLast(`Archived ${thread.from}`) },
                {
                  label: "Delete",
                  destructive: true,
                  onSelect: () => setLast(`Deleted ${thread.from}`),
                },
              ]}
            >
              <div className="flex flex-col px-4 py-3">
                <span className="font-medium text-foreground text-sm">{thread.from}</span>
                <span className="truncate text-muted-foreground text-sm">{thread.subject}</span>
              </div>
            </SwipeActions>
          </li>
        ))}
      </ul>
      <p className="m-0 min-h-5 text-muted-foreground text-sm" aria-live="polite">
        {last}
      </p>
    </div>
  );
}
