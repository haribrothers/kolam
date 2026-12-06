"use client";

import { useState } from "react";
import { Switch } from ".";

const tasks = [
  { name: "Write the release notes", done: true },
  { name: "Review the help page copy", done: false },
  { name: "Update the onboarding email", done: true },
  { name: "Fix the broken footer link", done: false },
];

export function SwitchCompactToolbarDemo() {
  const [showDone, setShowDone] = useState(false);
  const shown = tasks.filter((task) => showDone || !task.done);
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-medium">Tasks</h2>
        {/* The small size fits a dense toolbar; the change applies at once, with no save step. */}
        <Switch size="sm" label="Show completed" checked={showDone} onCheckedChange={setShowDone} />
      </div>
      <ul className="flex flex-col rounded-card border border-border bg-surface text-sm">
        {shown.map((task) => (
          <li
            key={task.name}
            className="flex items-center justify-between gap-3 border-border border-b p-3 last:border-b-0"
          >
            <span className={task.done ? "text-muted-foreground line-through" : undefined}>
              {task.name}
            </span>
            <span className="shrink-0 text-muted-foreground text-xs">
              {task.done ? "Done" : "To do"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
