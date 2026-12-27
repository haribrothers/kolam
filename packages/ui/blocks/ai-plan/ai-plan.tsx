"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "../../src/button";
import { Icon } from "../../src/icon";
import { Progress } from "../../src/progress";
import { Spinner } from "../../src/spinner";
import { type PlanStep, planSample } from "./sample-data";

export type { PlanStep } from "./sample-data";

const words: Record<PlanStep["status"], string> = {
  done: "Done",
  current: "In progress",
  next: "Next",
};

export interface AiPlanProps {
  title?: string;
  steps?: PlanStep[];
  /** Shows "Edit plan". */
  onEdit?: () => void;
  /** Shows "Stop". */
  onStop?: () => void;
  className?: string;
}

/**
 * What the agent means to do, step by step, and how far it has got: a numbered list where each
 * step shows a check, a spinner or its number and a word. The step in progress is announced when
 * it changes.
 */
export function AiPlan({
  title = planSample.title,
  steps = planSample.steps,
  onEdit,
  onStop,
  className,
}: AiPlanProps) {
  const done = steps.filter((step) => step.status === "done").length;
  const current = steps.find((step) => step.status === "current");
  const share = steps.length > 0 ? Math.round((done / steps.length) * 100) : 0;
  const [announced, setAnnounced] = useState("");
  const said = useRef(current?.title);
  useEffect(() => {
    if (current?.title === said.current) return;
    said.current = current?.title;
    setAnnounced(
      current ? `In progress: ${current.title}` : done === steps.length ? "Plan done" : "",
    );
  }, [current?.title, done, steps.length]);
  return (
    <section
      data-slot="ai-plan"
      aria-label={`Plan: ${title}`}
      className={`flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-4 ${className ?? ""}`}
    >
      <header className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="min-w-0 font-semibold text-foreground text-sm">
            <span className="text-muted-foreground">Plan · </span>
            {title}
          </h2>
          <span className="shrink-0 text-muted-foreground text-xs tabular-nums">
            <bdi>
              {done} of {steps.length}
            </bdi>
          </span>
        </div>
        <Progress value={share} size="sm" aria-label={`${done} of ${steps.length} steps done`} />
      </header>
      <ol className="flex flex-col">
        {steps.map((step, index) => (
          <li
            key={`${index}-${step.title}`}
            data-status={step.status}
            className="relative flex gap-3 pb-3 last:pb-0"
          >
            {index < steps.length - 1 ? (
              <span
                aria-hidden="true"
                className="absolute start-2.75 top-6.5 bottom-0.5 w-px -translate-x-1/2 bg-border rtl:translate-x-1/2"
              />
            ) : null}
            <span
              aria-hidden="true"
              className={`relative flex size-5.5 shrink-0 items-center justify-center rounded-full font-medium text-[0.6875rem] tabular-nums [&_svg]:size-3 ${
                step.status === "done"
                  ? "bg-success-subtle text-success-text"
                  : step.status === "current"
                    ? "bg-accent-subtle text-accent-text"
                    : "bg-muted text-muted-foreground"
              }`}
            >
              {step.status === "done" ? (
                <Icon name="check" />
              ) : step.status === "current" ? (
                <Spinner size="sm" delay={0} label="" role={undefined} className="text-inherit" />
              ) : (
                index + 1
              )}
            </span>
            <p className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 pt-0.5 text-sm leading-snug">
              <span className="sr-only">Step {index + 1}: </span>
              <span
                className={
                  step.status === "current"
                    ? "font-medium text-foreground"
                    : step.status === "done"
                      ? "text-foreground"
                      : "text-muted-foreground"
                }
              >
                {step.title}
              </span>
              <span
                className={`text-xs ${
                  step.status === "done"
                    ? "text-success-text"
                    : step.status === "current"
                      ? "text-accent-text"
                      : "text-muted-foreground"
                }`}
              >
                <span aria-hidden="true">· </span>
                <span className="sr-only">, </span>
                {words[step.status]}
              </span>
              {step.note ? (
                <span className="text-muted-foreground text-xs">
                  <span aria-hidden="true">· </span>
                  <span className="sr-only">, </span>
                  <bdi>{step.note}</bdi>
                </span>
              ) : null}
            </p>
          </li>
        ))}
      </ol>
      {onEdit || onStop ? (
        <footer className="flex flex-wrap gap-2 border-border border-t pt-3">
          {onEdit ? (
            <Button variant="outline" size="sm" startIcon={<Icon name="pencil" />} onClick={onEdit}>
              Edit plan
            </Button>
          ) : null}
          {onStop ? (
            <Button variant="ghost" size="sm" startIcon={<Icon name="stop" />} onClick={onStop}>
              Stop
            </Button>
          ) : null}
        </footer>
      ) : null}
      <span role="status" className="sr-only">
        {announced}
      </span>
    </section>
  );
}
