import type { ReactNode } from "react";
import { tv } from "tailwind-variants";
import { shimmerText } from "../../system/shimmer";

export const markerStyles = tv({
  slots: {
    // Runs the full width of the thread.
    root: "flex w-full min-w-0 items-center gap-2 text-[0.8125rem] text-muted-foreground leading-normal",
    icon: "flex shrink-0 items-center [&_svg]:size-icon-sm",
    label: "min-w-0",
    // The rule either side of a separator's label.
    line: "h-px min-w-4 flex-1 bg-border",
    // The separator itself, when an action follows it on the same row.
    rule: "flex min-w-0 flex-1 items-center gap-2",
    action: "ms-auto flex shrink-0 items-center",
  },
  variants: {
    variant: {
      status: { root: "justify-center" },
      // A person's name in the note reads in the foreground colour.
      note: {
        root: "justify-center",
        label:
          "[&_b]:font-medium [&_b]:text-foreground [&_strong]:font-medium [&_strong]:text-foreground",
      },
      separator: { root: "text-xs", label: "shrink-0 text-center" },
      bordered: {
        root: "rounded-overlay border border-border bg-surface px-3 py-2.5",
        label: "flex-1 text-start",
      },
    },
    tone: {
      default: {},
      accent: { label: "text-accent-text", icon: "text-accent-text", line: "bg-accent" },
    },
    state: {
      running: {},
      done: {},
    },
  },
  compoundVariants: [
    // While it runs, the label shimmers; with reduced motion it is plain muted text.
    { variant: "status", state: "running", class: { label: shimmerText } },
    { variant: "status", state: "done", class: { icon: "text-success-text" } },
  ],
  defaultVariants: { variant: "status", tone: "default", state: "running" },
});

export interface MarkerProps {
  /** status: what is happening now. note: a short event. separator: a labelled break. bordered: a row with an action. */
  variant?: "status" | "note" | "separator" | "bordered";
  /** The words on the line. A separator is named by them. */
  label: ReactNode;
  /** Status only: running shows a spinner and a shimmer; done shows a check. */
  state?: "running" | "done";
  /** Shown before the label, such as a 20 px avatar on a note. A status shows its own. */
  icon?: ReactNode;
  /** accent draws the label and line in the accent colour, such as "3 new messages". */
  tone?: "default" | "accent";
  /** One action at the end of the row, such as a "Show summary" button, or "Restore" after a separator. Its only Tab stop. */
  action?: ReactNode;
}
