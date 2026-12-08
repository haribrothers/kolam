"use client";

import { type ReactNode, useId } from "react";
import { shimmerKeyframes } from "../../system/shimmer";
import { Spinner } from "../spinner";
import { type MarkerProps, markerStyles } from "./styles";

function CheckIcon() {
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
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

/**
 * A quiet line in a thread: what is happening now, a short note, or a labelled break. Only its
 * action, when it has one, is a Tab stop.
 */
export function Marker({
  variant = "status",
  label,
  state = "running",
  icon,
  tone = "default",
  action,
  className,
}: MarkerProps & { className?: string }) {
  const labelId = useId();
  const styles = markerStyles({ variant, tone, state });
  const text = (
    <span id={labelId} data-slot="marker-label" className={styles.label()}>
      {label}
    </span>
  );

  if (variant === "separator") {
    return (
      // biome-ignore lint/a11y/useSemanticElements: an hr can't hold the label it is named by.
      <div
        role="separator"
        aria-labelledby={labelId}
        data-slot="marker"
        data-variant="separator"
        data-tone={tone}
        className={styles.root({ className })}
      >
        <span aria-hidden="true" data-slot="marker-line" className={styles.line()} />
        {icon ? <span className={styles.icon()}>{icon}</span> : null}
        {text}
        <span aria-hidden="true" data-slot="marker-line" className={styles.line()} />
      </div>
    );
  }

  let shown: ReactNode = icon;
  if (variant === "status") {
    // The same row turns from running to done, so the change is announced and never adds a row.
    shown =
      state === "running" ? (
        <>
          <style href="kolam-shimmer" precedence="kolam">
            {shimmerKeyframes}
          </style>
          {/* The label says what is loading, so the spinner adds no words of its own. */}
          <Spinner size="sm" delay={0} label="" role={undefined} aria-hidden="true" />
        </>
      ) : (
        <CheckIcon />
      );
  }

  return (
    <div
      role={variant === "status" ? "status" : undefined}
      data-slot="marker"
      data-variant={variant}
      data-state={variant === "status" ? state : undefined}
      data-tone={tone}
      className={styles.root({ className })}
    >
      {shown ? (
        // The avatar on a note repeats the name in the text, so assistive tech skips it.
        <span data-slot="marker-icon" aria-hidden="true" className={styles.icon()}>
          {shown}
        </span>
      ) : null}
      {text}
      {action ? (
        <span data-slot="marker-action" className={styles.action()}>
          {action}
        </span>
      ) : null}
    </div>
  );
}
