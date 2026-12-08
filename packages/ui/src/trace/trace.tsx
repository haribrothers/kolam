"use client";

import { type ReactNode, useState } from "react";
import { shimmerKeyframes } from "../../system/shimmer";
import { CodeBlock } from "../code-block";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../collapsible";
import { Spinner } from "../spinner";
import {
  asJson,
  hasDetail,
  SKIPPED,
  statusWord,
  type TraceProps,
  type TraceStep,
  traceStyles,
} from "./styles";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const CheckIcon = () => (
  <Icon>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Icon>
);
const AlertIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5v5M12 16h.01" />
  </Icon>
);
const WaitingIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="9" strokeDasharray="3 3" />
  </Icon>
);
const SkippedIcon = () => (
  <Icon>
    <path d="M7 12h10" />
  </Icon>
);
/** The tile's icon when a step brings none: a tool. */
const StepIcon = () => (
  <Icon>
    <path d="M14.5 6.5a4 4 0 0 0-5.2 5.2L4 17v3h3l5.3-5.3a4 4 0 0 0 5.2-5.2l-2.5 2.5-2.5-.5-.5-2.5z" />
  </Icon>
);

function StatusIcon({ status }: { status: TraceStep["status"] }) {
  switch (status) {
    case "running":
      return (
        <Spinner
          size="sm"
          delay={0}
          label=""
          role={undefined}
          aria-hidden="true"
          className="text-inherit"
        />
      );
    case "done":
      return <CheckIcon />;
    case "failed":
      return <AlertIcon />;
    case "skipped":
      return <SkippedIcon />;
    default:
      return <WaitingIcon />;
  }
}

interface StepsProps {
  steps: TraceStep[];
  variant: NonNullable<TraceProps["variant"]>;
  open: string[];
  toggle: (id: string, open: boolean) => void;
}

function StepRow({ step, variant, open, toggle }: Omit<StepsProps, "steps"> & { step: TraceStep }) {
  const styles = traceStyles({ variant, status: step.status, running: step.status === "running" });
  const description = step.description ?? (step.status === "skipped" ? SKIPPED : null);
  const content = (
    <>
      <span data-slot="trace-icon" className={styles.icon()}>
        {step.icon ?? <StepIcon />}
      </span>
      <span className={styles.text()}>
        <span data-slot="trace-title" className={styles.title()}>
          {step.title}
        </span>
        {description ? (
          <span data-slot="trace-description" className={styles.description()}>
            {/* A separator for assistive technology, which reads the row as one line. */}
            <span className="sr-only">, </span>
            {description}
          </span>
        ) : null}
      </span>
      {step.duration ? (
        <span data-slot="trace-duration" className={styles.duration()}>
          <span className="sr-only">, </span>
          {step.duration}
        </span>
      ) : null}
      <span data-slot="trace-status" data-status={step.status} className={styles.status()}>
        <StatusIcon status={step.status} />
        <span className={styles.word()}>
          <span className="sr-only">, </span>
          {statusWord[step.status]}
        </span>
      </span>
    </>
  );

  if (!hasDetail(step)) {
    return (
      <li data-slot="trace-step" data-status={step.status} className={styles.step()}>
        <div data-trace-row="" className={styles.row()}>
          {content}
          <span className={styles.spacer()} />
        </div>
      </li>
    );
  }

  const isOpen = open.includes(step.id);
  const input =
    step.input === undefined ? null : (asJson(step.input) ?? JSON.stringify(step.input));
  const outputJson = asJson(step.output);
  return (
    <li data-slot="trace-step" data-status={step.status} className={styles.step()}>
      <Collapsible open={isOpen} onOpenChange={(next) => toggle(step.id, next)}>
        <CollapsibleTrigger data-trace-row="" className={styles.row()}>
          {content}
        </CollapsibleTrigger>
        <CollapsibleContent className={styles.detail()}>
          {input !== null ? (
            <div data-slot="trace-input" className="flex flex-col gap-1">
              <span className={styles.label()}>Input</span>
              <CodeBlock code={input} language="json" size="sm" wrap />
            </div>
          ) : null}
          {step.output !== undefined ? (
            <div data-slot="trace-output" className="flex flex-col gap-1">
              <span className={styles.label()}>Output</span>
              {outputJson !== null ? (
                <CodeBlock code={outputJson} language="json" size="sm" wrap />
              ) : (
                <p className={styles.output()}>{String(step.output)}</p>
              )}
            </div>
          ) : null}
          {step.detail}
          {step.steps?.length ? (
            <Steps steps={step.steps} variant={variant} open={open} toggle={toggle} nested />
          ) : null}
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}

function Steps({ steps, nested, ...props }: StepsProps & { nested?: boolean }) {
  const styles = traceStyles({ variant: props.variant });
  return (
    <ol
      data-slot={nested ? "trace-steps" : undefined}
      className={nested ? styles.nested() : undefined}
    >
      {steps.map((step) => (
        <StepRow key={step.id} step={step} {...props} />
      ))}
    </ol>
  );
}

/**
 * The steps an assistant took, one row each. A step with input, output, detail or a subagent's
 * steps is a disclosure button that opens them; a running step's title shimmers.
 */
export function Trace({
  steps,
  variant = "default",
  open,
  onOpenChange,
  "aria-label": ariaLabel = "Steps",
  className,
}: TraceProps & { children?: ReactNode; className?: string }) {
  const [ownOpen, setOwnOpen] = useState<string[]>([]);
  const shown = open ?? ownOpen;
  const toggle = (id: string, next: boolean) => {
    const ids = next
      ? [...shown.filter((item) => item !== id), id]
      : shown.filter((item) => item !== id);
    if (open === undefined) setOwnOpen(ids);
    onOpenChange?.(ids);
  };
  const styles = traceStyles({ variant });
  return (
    <>
      <style href="kolam-shimmer" precedence="kolam">
        {shimmerKeyframes}
      </style>
      <ol
        data-slot="trace"
        data-variant={variant}
        aria-label={ariaLabel}
        className={styles.root({ className })}
      >
        {steps.map((step) => (
          <StepRow key={step.id} step={step} variant={variant} open={shown} toggle={toggle} />
        ))}
      </ol>
    </>
  );
}
