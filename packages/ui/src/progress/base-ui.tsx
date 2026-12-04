"use client";

import { Progress as BaseProgress } from "@base-ui/react/progress";
import {
  clampPercent,
  type ProgressProps,
  progressKeyframes,
  progressStyles,
  RING_LENGTH,
  RING_RADIUS,
  segmentFills,
  useProgressAnnouncement,
} from "./styles";

/**
 * Shows how much of a task is done, or, without a value, that it is under way. Screen readers
 * hear when it starts and when it ends, not every percent.
 */
export function Progress({
  value,
  size,
  variant = "bar",
  segments,
  label,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: ProgressProps) {
  const indeterminate = value == null;
  const percent = indeterminate ? null : clampPercent(value);
  const complete = percent === 100;
  const styles = progressStyles({ size, segmented: Boolean(segments && segments > 1) });
  const announcement = useProgressAnnouncement(label, value);

  return (
    <div
      data-slot="progress"
      data-variant={variant}
      className={variant === "circular" ? styles.circle({ className }) : styles.root({ className })}
      {...props}
    >
      <style href="kolam-progress" precedence="kolam">
        {progressKeyframes}
      </style>
      <BaseProgress.Root
        value={percent}
        // Only set names that are given, so Base UI keeps the label it links itself.
        {...(ariaLabel || variant === "circular" ? { "aria-label": ariaLabel ?? label } : {})}
        {...(ariaLabelledBy ? { "aria-labelledby": ariaLabelledBy } : {})}
        className={variant === "circular" ? undefined : styles.body()}
      >
        {variant === "circular" ? (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={styles.ring()}>
            <circle
              cx="12"
              cy="12"
              r={RING_RADIUS}
              strokeWidth="3"
              className={styles.ringTrack()}
            />
            <g
              data-motion-essential={indeterminate ? "" : undefined}
              className={indeterminate ? styles.ringSpin() : undefined}
            >
              <circle
                cx="12"
                cy="12"
                r={RING_RADIUS}
                strokeWidth="3"
                strokeLinecap="round"
                data-complete={complete ? "" : undefined}
                className={styles.ringIndicator()}
                strokeDasharray={RING_LENGTH}
                strokeDashoffset={RING_LENGTH * (1 - (percent ?? 25) / 100)}
              />
            </g>
          </svg>
        ) : (
          <>
            {label ? (
              <div className={styles.header()}>
                <BaseProgress.Label className={styles.label()}>{label}</BaseProgress.Label>
                {indeterminate ? null : (
                  <span aria-hidden="true" className={styles.value()}>
                    {complete ? <CheckIcon /> : `${Math.round(percent ?? 0)}%`}
                  </span>
                )}
              </div>
            ) : null}
            <BaseProgress.Track className={styles.track()}>
              {indeterminate ? (
                <span
                  data-slot="progress-sweep"
                  data-motion-essential=""
                  className={styles.sweep()}
                />
              ) : segments && segments > 1 ? (
                segmentFills(percent ?? 0, segments).map((fill, index) => (
                  <span key={index} data-slot="progress-segment" className={styles.segment()}>
                    <span
                      data-complete={complete ? "" : undefined}
                      className={styles.segmentFill()}
                      style={{ width: `${fill * 100}%` }}
                    />
                  </span>
                ))
              ) : (
                <BaseProgress.Indicator
                  data-slot="progress-indicator"
                  className={styles.indicator()}
                />
              )}
            </BaseProgress.Track>
          </>
        )}
      </BaseProgress.Root>
      <span role="status" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}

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
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.5l2.5 2.5L16 9.5" />
    </svg>
  );
}
