import { tv } from "tailwind-variants";
import { focusRing } from "../../system/control";

export const stepperStyles = tv({
  slots: {
    root: "flex text-sm",
    step: "flex min-w-0",
    // The part that takes clicks: a button on a clickable stepper, otherwise a plain row.
    trigger: [
      "flex min-w-0 items-center gap-2 rounded-badge text-start",
      "pointer-coarse:min-h-touch-min",
      "enabled:cursor-pointer enabled:hover:underline",
      "disabled:cursor-not-allowed",
      focusRing,
    ],
    indicator: [
      "flex size-6 shrink-0 items-center justify-center rounded-full border font-medium text-xs [&_svg]:size-3.5",
      "transition-colors duration-(--duration-fast) ease-standard",
    ],
    body: "flex min-w-0 flex-col",
    title: "truncate",
    description: "caption truncate text-muted-foreground",
    connector: "shrink-0 bg-border data-complete:bg-primary",
  },
  variants: {
    orientation: {
      horizontal: {
        root: "w-full items-center gap-3",
        step: "items-center gap-3 [&:not(:last-child)]:flex-1",
        connector: "h-px min-w-6 flex-1",
      },
      vertical: {
        root: "flex-col gap-1",
        step: "flex-col gap-1",
        connector: "ms-3 h-3 w-px",
      },
    },
    status: {
      complete: {
        indicator: "border-primary bg-primary text-primary-foreground",
        title: "text-foreground",
      },
      current: {
        indicator:
          "border-[length:var(--stepper-indicator-border-width,2px)] border-primary bg-surface text-foreground",
        title: "font-semibold text-foreground",
      },
      upcoming: {
        indicator: "border-border bg-surface text-muted-foreground",
        title: "text-muted-foreground",
      },
      error: {
        indicator: "border-danger-soft bg-danger-soft text-danger-text",
        title: "text-foreground",
        description: "text-danger-text",
      },
      skipped: {
        indicator: "border-border border-dashed bg-surface text-muted-foreground",
        title: "text-muted-foreground line-through",
      },
    },
  },
  defaultVariants: { orientation: "horizontal", status: "upcoming" },
});

export type StepStatus = "complete" | "current" | "upcoming" | "error" | "skipped";

export interface StepperStep {
  label: string;
  /** A second line under the label. On a step with an error, the error text. */
  description?: string;
  /** Overrides the status that `current` gives the step. */
  status?: StepStatus;
}

export interface StepperProps {
  /** The steps in order, each with a label and an optional description. */
  steps: StepperStep[];
  /** The index of the step the person is on. Earlier steps are complete, later ones upcoming. */
  current?: number;
  orientation?: "horizontal" | "vertical";
  /** Steps already reached are buttons that go back to them; steps ahead stay disabled. */
  clickable?: boolean;
  /** Called with the step's index when a clickable step is chosen. */
  onStepClick?: (index: number) => void;
  /** Names the list of steps for screen readers. Defaults to "Progress". */
  "aria-label"?: string;
  className?: string;
}

/** Each step's status: its own, or what its place before or after `current` makes it. */
export function stepStatuses(steps: readonly StepperStep[], current: number | undefined) {
  const at = current ?? steps.findIndex((step) => step.status === "current");
  return steps.map((step, index): StepStatus => {
    if (step.status) return step.status;
    if (at < 0) return index === 0 ? "current" : "upcoming";
    if (index < at) return "complete";
    return index === at ? "current" : "upcoming";
  });
}

/** Words for the status that the indicator shows only as a shape or colour. */
export const statusText: Record<StepStatus, string> = {
  complete: "completed",
  current: "current step",
  upcoming: "not started",
  error: "has an error",
  skipped: "skipped",
};
