"use client";

import { useId } from "react";
import { Checkbox } from "../../src/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../../src/collapsible";
import { type QueueItem, queueSample } from "./sample-data";

export type { QueueItem } from "./sample-data";

export interface AiQueueProps {
  items?: QueueItem[];
  /** The item being worked on now, in medium weight. */
  currentId?: string;
  /** Lets the person tick items; without it the boxes are read only. */
  onToggle?: (id: string, done: boolean) => void;
  className?: string;
}

/**
 * The agent's to-do list: what is left, with the one in hand in medium weight, then what is done,
 * folded and struck through. Without `onToggle` every box is read only.
 */
export function AiQueue({
  items = queueSample.items,
  currentId = items === queueSample.items ? queueSample.currentId : undefined,
  onToggle,
  className,
}: AiQueueProps) {
  const headingId = useId();
  const open = items.filter((item) => !item.done);
  const done = items.filter((item) => item.done);
  const row = (item: QueueItem) => (
    <li key={item.id} className="flex min-h-8 items-center">
      <Checkbox
        checked={item.done}
        onCheckedChange={onToggle ? (next) => onToggle(item.id, next) : undefined}
        aria-readonly={onToggle ? undefined : true}
        aria-current={item.id === currentId ? "step" : undefined}
        label={
          <span
            className={
              item.done
                ? "text-muted-foreground line-through decoration-muted-foreground"
                : item.id === currentId
                  ? "font-medium text-foreground"
                  : "text-foreground"
            }
          >
            {item.title}
          </span>
        }
        className={onToggle ? undefined : "[&_button]:cursor-default"}
      />
    </li>
  );
  return (
    <section
      data-slot="ai-queue"
      aria-labelledby={headingId}
      className={`flex min-w-0 flex-col gap-2 rounded-card border border-border bg-surface p-4 ${className ?? ""}`}
    >
      <header className="flex items-baseline justify-between gap-3">
        <h2 id={headingId} className="font-semibold text-foreground text-sm">
          To do
        </h2>
        <span className="text-muted-foreground text-xs tabular-nums">
          <bdi>{open.length} left</bdi>
        </span>
      </header>
      {open.length > 0 ? (
        <ul aria-label="Left to do" className="flex flex-col">
          {open.map(row)}
        </ul>
      ) : (
        <p className="py-1 text-muted-foreground text-sm">Nothing left to do.</p>
      )}
      {done.length > 0 ? (
        <Collapsible className="border-border border-t pt-2">
          <CollapsibleTrigger className="-ms-1.5 min-h-7 w-fit justify-start gap-1.5 px-1.5 font-normal text-muted-foreground text-xs hover:text-foreground">
            Done · {done.length}
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ul aria-label="Done" className="flex flex-col">
              {done.map(row)}
            </ul>
          </CollapsibleContent>
        </Collapsible>
      ) : null}
    </section>
  );
}
