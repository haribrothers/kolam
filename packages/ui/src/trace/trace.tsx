"use client";

import { type ReactNode, useEffect, useState } from "react";
import { shimmerKeyframes } from "../../system/shimmer";
import { CodeBlock } from "../code-block";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../collapsible";
import { Icon } from "../icon";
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

const CheckIcon = () => <Icon name="check" />;
const AlertIcon = () => <Icon name="alert-circle" />;
const WaitingIcon = () => <Icon name="circle-dashed" />;
const SkippedIcon = () => <Icon name="minus" />;
/** The tile's icon when a step brings none: a tool. */
const StepIcon = () => <Icon name="wrench" />;

/** A step that ends sooner than this never shows a spinner. */
const SPINNER_AFTER = 300;

/**
 * The spinner keeps its place from the start and shows after a moment. A timer does the waiting,
 * not a transition, so it waits just as long with reduced motion.
 */
function RunningIcon() {
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), SPINNER_AFTER);
    return () => clearTimeout(timer);
  }, []);
  return (
    <Spinner
      size="sm"
      delay={0}
      label=""
      role={undefined}
      aria-hidden="true"
      className={late ? "text-inherit" : "invisible text-inherit"}
    />
  );
}

function StatusIcon({ status }: { status: TraceStep["status"] }) {
  switch (status) {
    case "running":
      return <RunningIcon />;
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
            <bdi>{description}</bdi>
          </span>
        ) : null}
      </span>
      {step.duration ? (
        <span data-slot="trace-duration" className={styles.duration()}>
          <span className="sr-only">, </span>
          {/* Set apart, so a right-to-left row doesn't turn "0.4 s" into "s 0.4". */}
          <bdi>{step.duration}</bdi>
        </span>
      ) : null}
      <span data-slot="trace-status" data-status={step.status} className={styles.status()}>
        <StatusIcon status={step.status} />
        <span className={styles.word()}>
          <span className="sr-only">, </span>
          {step.statusLabel ?? statusWord[step.status]}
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
  role,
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
  const rows = steps.map((step) => (
    <StepRow key={step.id} step={step} variant={variant} open={shown} toggle={toggle} />
  ));
  return (
    <>
      <style href="kolam-shimmer" precedence="kolam">
        {shimmerKeyframes}
      </style>
      {role ? (
        // The role goes around the list, since a list with another role stops being one.
        // biome-ignore lint/a11y/useAriaPropsSupportedByRole: the roles a trace takes can be named
        <div
          role={role}
          data-slot="trace"
          data-variant={variant}
          aria-label={ariaLabel}
          className={styles.root({ className })}
        >
          <ol aria-label={ariaLabel} className={styles.nested()}>
            {rows}
          </ol>
        </div>
      ) : (
        <ol
          data-slot="trace"
          data-variant={variant}
          aria-label={ariaLabel}
          className={styles.root({ className })}
        >
          {rows}
        </ol>
      )}
    </>
  );
}
