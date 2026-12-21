"use client";

import { useId } from "react";
import { Badge } from "../../src/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../../src/collapsible";
import { Icon, type IconName } from "../../src/icon";
import { Spinner } from "../../src/spinner";
import { Trace, type TraceStep } from "../../src/trace";
import { subagentSample } from "./sample-data";

export interface AiSubagentProps {
  /** The agent's name, such as "Research agent". */
  name?: string;
  /** The tile's icon. Default a sparkle. */
  icon?: IconName;
  /** What it was asked to do. */
  task?: string;
  status?: "running" | "done" | "failed";
  durationMs?: number;
  /** What it did, as trace steps. */
  steps?: TraceStep[];
  /** What it came back with. */
  result?: string;
  /** Shows the steps at first. Default true. */
  defaultOpen?: boolean;
  className?: string;
}

const statusWords = { running: "Working", done: "Done", failed: "Failed" } as const;

/** "6.1 s", "1 min 4 s". */
const time = (durationMs: number | undefined) => {
  if (durationMs === undefined) return undefined;
  if (durationMs < 60_000) return `${(durationMs / 1000).toFixed(1)} s`;
  const whole = Math.round(durationMs / 1000);
  return `${Math.floor(whole / 60)} min ${whole % 60} s`;
};

/**
 * Work handed to another agent: its tile, name and task, its status with the time, its steps as a
 * trace, which fold away, and the result it came back with.
 */
export function AiSubagent({
  name = subagentSample.name,
  icon = name === subagentSample.name ? subagentSample.icon : "sparkles",
  task = subagentSample.task,
  status = subagentSample.status,
  durationMs = subagentSample.durationMs,
  steps = subagentSample.steps,
  result = subagentSample.result,
  defaultOpen = true,
  className,
}: AiSubagentProps) {
  const headingId = useId();
  const took = status === "running" ? undefined : time(durationMs);
  const badge = (
    <Badge
      variant={status === "done" ? "success" : status === "failed" ? "danger" : "accent"}
      className="shrink-0 tabular-nums"
    >
      {/* The badge truncates its label as a block, so the icon and words share a row here. */}
      <span className="inline-flex items-center gap-1">
        {status === "running" ? (
          <Spinner
            size="sm"
            delay={0}
            label=""
            role={undefined}
            aria-hidden="true"
            className="size-3 text-inherit"
          />
        ) : (
          <Icon name={status === "done" ? "check" : "alert-circle"} />
        )}
        {statusWords[status]}
        {took ? ` · ${took}` : ""}
      </span>
    </Badge>
  );
  return (
    <section
      data-slot="ai-subagent"
      data-status={status}
      aria-labelledby={headingId}
      className={`flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-3 ${className ?? ""}`}
    >
      <header className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-control bg-accent-subtle text-accent-text"
        >
          <Icon name={icon} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 id={headingId} className="font-medium text-foreground text-sm leading-5">
            {name}
          </h2>
          <p className="text-muted-foreground text-xs leading-4">{task}</p>
        </div>
        {badge}
      </header>
      {steps.length > 0 ? (
        <Collapsible defaultOpen={defaultOpen}>
          <CollapsibleTrigger className="-ms-1 min-h-7 w-fit justify-start gap-1.5 px-1.5 font-normal text-muted-foreground text-xs hover:text-foreground">
            {steps.length} {steps.length === 1 ? "step" : "steps"}
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-1.5">
            <Trace steps={steps} variant="compact" aria-label={`Steps of ${name}`} />
          </CollapsibleContent>
        </Collapsible>
      ) : null}
      {result ? (
        <div className="flex flex-col gap-1 rounded-control bg-muted px-3 py-2.5">
          <span className="font-medium text-muted-foreground text-xs">Result</span>
          <p className="whitespace-pre-line break-words text-foreground text-sm leading-relaxed">
            {result}
          </p>
        </div>
      ) : null}
      <span role="status" className="sr-only">
        {status === "running" ? "" : `${name} ${statusWords[status].toLowerCase()}`}
      </span>
    </section>
  );
}
