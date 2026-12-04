"use client";

import { useId } from "react";
import { type StepperProps, statusText, stepperStyles, stepStatuses } from "./styles";

/**
 * Shows progress through a multi-step task. The current step has aria-current="step"; a step
 * with an error shows "!" and its error text. On a clickable stepper, steps already reached are
 * buttons and steps ahead are disabled.
 */
export function Stepper({
  steps,
  current,
  orientation = "horizontal",
  clickable = false,
  onStepClick,
  "aria-label": ariaLabel = "Progress",
  className,
}: StepperProps) {
  const id = useId();
  const statuses = stepStatuses(steps, current);
  // Every step up to the furthest one reached can be revisited.
  const reachedUpTo = statuses.reduce(
    (furthest, status, index) => (status === "upcoming" ? furthest : index),
    -1,
  );
  const { root } = stepperStyles({ orientation });

  return (
    <ol
      data-slot="stepper"
      data-orientation={orientation}
      aria-label={ariaLabel}
      className={root({ className })}
    >
      {steps.map((step, index) => {
        const status = statuses[index] ?? "upcoming";
        const styles = stepperStyles({ orientation, status });
        const isCurrent = status === "current";
        const descriptionId = `${id}-${index}-description`;
        const content = (
          <>
            <span data-slot="stepper-indicator" aria-hidden="true" className={styles.indicator()}>
              {status === "complete" ? <CheckIcon /> : status === "error" ? "!" : index + 1}
            </span>
            <span className={styles.body()}>
              <span data-slot="stepper-title" className={styles.title()}>
                {step.label}
                {status === "complete" || status === "error" || status === "skipped" ? (
                  <span className="sr-only">{`, ${statusText[status]}`}</span>
                ) : null}
              </span>
              {step.description ? (
                <span
                  id={descriptionId}
                  data-slot="stepper-description"
                  aria-hidden={clickable || undefined}
                  className={styles.description()}
                >
                  {step.description}
                </span>
              ) : null}
            </span>
          </>
        );
        const last = index === steps.length - 1;
        return (
          <li
            key={`${index}-${step.label}`}
            data-slot="stepper-step"
            data-status={status}
            aria-current={!clickable && isCurrent ? "step" : undefined}
            className={styles.step()}
          >
            {clickable ? (
              <button
                type="button"
                data-slot="stepper-trigger"
                disabled={index > reachedUpTo}
                aria-current={isCurrent ? "step" : undefined}
                aria-describedby={step.description ? descriptionId : undefined}
                onClick={() => onStepClick?.(index)}
                className={styles.trigger()}
              >
                {content}
              </button>
            ) : (
              <div data-slot="stepper-trigger" className={styles.trigger()}>
                {content}
              </div>
            )}
            {last ? null : (
              <span
                aria-hidden="true"
                data-slot="stepper-connector"
                data-complete={status === "complete" ? "" : undefined}
                className={styles.connector()}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12l5 5 9-11" />
    </svg>
  );
}
