"use client";

import { type ReactNode, useId } from "react";
import { shimmerKeyframes } from "../../system/shimmer";
import { Icon } from "../icon";
import { Spinner } from "../spinner";
import { type MarkerProps, markerStyles } from "./styles";

function CheckIcon() {
  return <Icon name="check" />;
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
    const row = {
      "data-slot": "marker",
      "data-variant": "separator",
      "data-tone": tone,
      className: styles.root({ className }),
    };
    const line = (
      // biome-ignore lint/a11y/useSemanticElements: an hr can't hold the label it is named by.
      <div
        role="separator"
        aria-labelledby={labelId}
        {...(action ? { className: styles.rule() } : row)}
      >
        <span aria-hidden="true" data-slot="marker-line" className={styles.line()} />
        {icon ? <span className={styles.icon()}>{icon}</span> : null}
        {text}
        <span aria-hidden="true" data-slot="marker-line" className={styles.line()} />
      </div>
    );
    if (!action) return line;
    // Assistive tech reads nothing inside a separator but its name, so the action sits beside it.
    return (
      <div {...row}>
        {line}
        <span data-slot="marker-action" className={styles.action()}>
          {action}
        </span>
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
