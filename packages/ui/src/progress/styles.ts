import { type ComponentProps, useEffect, useRef, useState } from "react";
import { tv } from "tailwind-variants";

/** The sweep of an indeterminate bar and the turn of an indeterminate ring. Added once. */
export const progressKeyframes =
  "@keyframes kolam-progress-sweep{from{transform:translateX(-100%)}to{transform:translateX(250%)}}@keyframes kolam-progress-spin{to{transform:rotate(1turn)}}";

export const progressStyles = tv({
  slots: {
    root: "w-full min-w-0",
    circle: "inline-flex",
    body: "flex flex-col gap-2",
    header: "flex items-center justify-between gap-3 text-foreground text-sm",
    label: "min-w-0 truncate",
    value: "shrink-0 text-muted-foreground tabular-nums [&_svg]:size-icon-md [&_svg]:text-success",
    track: "relative flex w-full gap-1 overflow-hidden rounded-full bg-track",
    indicator: [
      "h-full rounded-full bg-primary transition-[width] duration-(--duration-slow) ease-standard",
      "data-complete:bg-success",
    ],
    // Sweeps across while the length of the work is unknown; with reduced motion it moves three
    // times slower and evenly instead of sweeping.
    sweep: [
      "absolute inset-y-0 left-0 w-2/5 rounded-full bg-primary",
      "animate-[kolam-progress-sweep_var(--duration-loop)_var(--ease-in-out)_infinite]",
      "motion-reduce:animate-[kolam-progress-sweep_calc(var(--duration-loop)*3)_linear_infinite]",
    ],
    segment:
      "relative h-full flex-1 overflow-hidden bg-track first:rounded-s-full last:rounded-e-full",
    segmentFill:
      "absolute inset-y-0 start-0 bg-primary transition-[width] duration-(--duration-slow) ease-standard data-complete:bg-success",
    ring: "-rotate-90 shrink-0",
    ringTrack: "stroke-track",
    ringIndicator: [
      "stroke-primary transition-[stroke-dashoffset] duration-(--duration-slow) ease-standard",
      "data-complete:stroke-success",
    ],
    ringSpin: [
      "origin-center animate-[kolam-progress-spin_calc(var(--duration-slower)*2)_linear_infinite]",
      "motion-reduce:animate-[kolam-progress-spin_calc(var(--duration-slower)*6)_linear_infinite]",
    ],
  },
  variants: {
    size: {
      sm: { track: "h-1", ring: "size-6" },
      md: { track: "h-1.5", ring: "size-10" },
      lg: { track: "h-2", ring: "size-14" },
    },
    segmented: {
      true: { track: "bg-transparent" },
    },
  },
  defaultVariants: { size: "md" },
});

export interface ProgressProps extends Omit<ComponentProps<"div">, "children"> {
  /** How much is done, from 0 to 100. `null` or nothing: under way, amount unknown. */
  value?: number | null;
  /** Bar height: sm 4 px, md 6 px, lg 8 px. */
  size?: "sm" | "md" | "lg";
  variant?: "bar" | "circular";
  /** Splits the bar into equal steps, such as 4 for a 4-step flow. */
  segments?: number;
  /** What is in progress ("Uploading"). Shown above the bar and read with its value. */
  label?: string;
}

/** The ring's circumference in its 24-unit view box. */
export const RING_RADIUS = 9.5;
export const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

export const clampPercent = (value: number) => Math.min(100, Math.max(0, value));

/** How full each step of a segmented bar is, from 0 to 1. */
export function segmentFills(value: number, segments: number): number[] {
  const steps = (clampPercent(value) / 100) * segments;
  return Array.from({ length: segments }, (_, index) => Math.min(1, Math.max(0, steps - index)));
}

/**
 * What a polite live region says about the task: once when it starts and once when it ends.
 * Every update in between stays silent; the progress bar itself is never a live region.
 */
export function useProgressAnnouncement(
  label: string | undefined,
  value: number | null | undefined,
): string {
  const [message, setMessage] = useState("");
  const started = useRef(false);
  const name = label || "Progress";
  const complete = value != null && value >= 100;
  useEffect(() => {
    if (complete) {
      setMessage(`${name} complete`);
      started.current = false;
    } else if (!started.current) {
      started.current = true;
      setMessage(`${name} started`);
    }
  }, [complete, name]);
  return message;
}
