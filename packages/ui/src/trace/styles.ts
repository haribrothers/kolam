import type { AriaRole, ReactNode } from "react";
import { tv } from "tailwind-variants";
import { shimmerText } from "../../system/shimmer";

export const traceStyles = tv({
  slots: {
    root: "flex w-full flex-col gap-0.5 rounded-card border border-border bg-surface p-1.5 text-foreground",
    // A subagent's steps sit in the step's detail, so they start under its title.
    nested: "flex flex-col gap-0.5",
    step: "flex min-w-0 flex-col",
    // One row: icon, title and description, duration, status. A row with detail is a button.
    row: [
      "flex w-full min-w-0 items-center gap-2.5 rounded-control px-2 py-1.5 text-start font-normal",
      "pointer-coarse:min-h-touch-min",
    ],
    icon: "flex size-6 shrink-0 items-center justify-center rounded-badge bg-muted text-muted-foreground [&_svg]:size-3.5",
    text: "flex min-w-0 flex-1 flex-col",
    title: "w-fit max-w-full truncate font-medium text-foreground text-sm leading-snug",
    description: "text-muted-foreground text-xs leading-snug",
    duration: "shrink-0 text-muted-foreground text-xs tabular-nums",
    status: "flex shrink-0 items-center gap-1 text-xs [&_svg]:size-3.5",
    word: "",
    // The chevron's place on a row without detail, so durations and statuses line up.
    spacer: "size-icon-md shrink-0",
    // The detail lines up with the title: the row's padding, the 24 px tile and the gap.
    detail: "flex min-w-0 flex-col gap-2 ps-10.5 pe-2 pb-2",
    label: "font-medium text-muted-foreground text-xs uppercase tracking-wide",
    output: "whitespace-pre-wrap break-words text-foreground text-sm",
  },
  variants: {
    variant: {
      default: { row: "min-h-9" },
      // 28 px rows; descriptions and status words are read, not shown.
      compact: { row: "min-h-7 py-0.5", description: "sr-only", word: "sr-only" },
    },
    running: { true: { title: shimmerText } },
    status: {
      // The dashed circle is faint; its word stays readable.
      pending: { status: "text-muted-foreground [&_svg]:text-faint-foreground" },
      running: { status: "text-accent-text" },
      done: { status: "text-success-text" },
      failed: { status: "text-danger-text" },
      skipped: { status: "text-muted-foreground" },
    },
  },
  defaultVariants: { variant: "default" },
});

export interface TraceStep {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  status: "pending" | "running" | "done" | "failed" | "skipped";
  /**
   * The word shown and read for this step's status in place of "Waiting", "Running", "Done",
   * "Failed" or "Skipped", such as "Needs your OK", "Denied" or "Passed". The icon stays.
   */
  statusLabel?: string;
  /** How long it took, such as "1.2 s". */
  duration?: string;
  /** What the tool was given: shown as JSON in a code block. */
  input?: unknown;
  /** What the tool returned: text, or a code block when it is JSON. */
  output?: unknown;
  /** Anything else to show when the step is open. */
  detail?: ReactNode;
  /** A subagent's steps, shown indented when the step is open. */
  steps?: TraceStep[];
}

export interface TraceProps {
  steps: TraceStep[];
  /** compact: 28 px rows with the descriptions hidden. */
  variant?: "default" | "compact";
  /** The ids of the open steps, when you control them. */
  open?: string[];
  onOpenChange?: (ids: string[]) => void;
  /**
   * A role for the whole trace, such as "status", "log" or "group". The steps stay an ordered
   * list inside it, and `aria-label` names both.
   */
  role?: AriaRole;
  /** Names the list. Default "Steps". */
  "aria-label"?: string;
}

/** The word read and shown with each status. */
export const statusWord: Record<TraceStep["status"], string> = {
  pending: "Waiting",
  running: "Running",
  done: "Done",
  failed: "Failed",
  skipped: "Skipped",
};

/** What a skipped step says when it has no description of its own. */
export const SKIPPED = "Skipped because the step before failed.";

/** A step opens only when it has something to show. */
export const hasDetail = (step: TraceStep) =>
  step.input !== undefined ||
  step.output !== undefined ||
  step.detail != null ||
  Boolean(step.steps?.length);

/** Output that is JSON (an object, an array, or a string holding one) shows in a code block. */
export function asJson(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") {
    const text = value.trim();
    if (!/^[[{]/.test(text)) return null;
    try {
      return JSON.stringify(JSON.parse(text), null, 2);
    } catch {
      return null;
    }
  }
  if (typeof value === "object") return JSON.stringify(value, null, 2);
  return null;
}
