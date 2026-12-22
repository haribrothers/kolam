"use client";

import { Badge } from "../../src/badge";
import { Icon } from "../../src/icon";
import { Marker } from "../../src/marker";
import { Trace, type TraceStep } from "../../src/trace";
import { type TaskStep, taskSample } from "./sample-data";

export type { TaskStep } from "./sample-data";

export interface AiTaskProps {
  /** What the agent is doing, such as "Updating the checkout". */
  title?: string;
  /** How long it has run, such as "0:42". */
  elapsed?: string;
  /** While true the title shimmers beside a spinner; done, it shows a check. */
  running?: boolean;
  steps?: TaskStep[];
  className?: string;
}

/** "checkout.ts +12 −3" as a chip whose counts read "12 lines added, 3 removed". */
function FileChip({ file }: { file: string }) {
  const found = /^(.*?)\s+\+(\d+)\s+[−-](\d+)$/.exec(file);
  if (!found) {
    return (
      <Badge variant="outline" className="font-mono font-normal">
        {file}
      </Badge>
    );
  }
  const [, name, added, removed] = found;
  return (
    <Badge variant="outline" className="font-mono font-normal">
      <span className="inline-flex items-center gap-1.5">
        <span className="text-foreground">{name}</span>
        <span className="text-success-text">
          <bdi aria-hidden="true" dir="ltr">
            +{added}
          </bdi>
          <span className="sr-only">, {added} lines added</span>
        </span>
        <span className="text-danger-text">
          <bdi aria-hidden="true" dir="ltr">
            −{removed}
          </bdi>
          <span className="sr-only">, {removed} removed</span>
        </span>
      </span>
    </Badge>
  );
}

/**
 * The work in hand: a spinner and the shimmering title with the time it has taken, then its steps,
 * with the files each changed. The title row is a status, so a new title is announced.
 */
export function AiTask({
  title = taskSample.title,
  elapsed = taskSample.elapsed,
  running = taskSample.running,
  steps = taskSample.steps,
  className,
}: AiTaskProps) {
  const traced: TraceStep[] = steps.map((step, index) => ({
    id: `${index}`,
    title: step.title,
    status: step.status === "done" ? "done" : running ? "running" : "pending",
    icon: <Icon name={step.files?.length ? "file" : step.status === "done" ? "check" : "pencil"} />,
    description: step.files?.length ? (
      <span className="mt-1 flex flex-wrap gap-1.5">
        {step.files.map((file) => (
          <FileChip key={file} file={file} />
        ))}
      </span>
    ) : undefined,
  }));
  return (
    <section
      data-slot="ai-task"
      data-running={running ? "" : undefined}
      aria-label={title}
      className={`flex min-w-0 flex-col gap-2 ${className ?? ""}`}
    >
      <div className="flex items-center gap-3 px-1">
        <Marker
          variant="status"
          state={running ? "running" : "done"}
          label={title}
          className="min-w-0 flex-1 justify-start font-medium text-foreground text-sm"
        />
        <time dir="auto" className="shrink-0 text-muted-foreground text-xs tabular-nums">
          <span className="sr-only">Running for </span>
          {elapsed}
        </time>
      </div>
      <Trace steps={traced} aria-label={`Steps of ${title}`} />
    </section>
  );
}
