import type { ReactNode } from "react";
import { tv } from "tailwind-variants";
import type { ButtonProps } from "../button";

/** What a screen reader hears after the button's name. */
export const holdDescription = "Press and hold to confirm.";

export const holdToConfirmStyles = tv({
  slots: {
    root: "isolate overflow-hidden",
    // The fill grows from the reading start; it shows progress, so it moves with reduced motion too.
    fill: "pointer-events-none absolute inset-0 -z-10 origin-left rtl:origin-right",
    label: "relative",
    description: "sr-only",
  },
  variants: {
    tone: {
      primary: { fill: "bg-primary/20" },
      danger: { fill: "bg-danger/20" },
    },
  },
  defaultVariants: { tone: "primary" },
});

export interface HoldToConfirmProps
  extends Omit<ButtonProps, "onClick" | "onConfirm" | "loading" | "asChild" | "render"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "archive"
   */
  preset?: "archive" | "quick" | "careful" | "remove";
  /** Runs once the fill completes. */
  onConfirm?: () => void;
  /** How long to hold, in seconds: 0.6 to 3. */
  duration?: number;
  /** The fill's colour: `primary` at 20%, or `danger` at 20% for something destructive. */
  tone?: "primary" | "danger";
  /** What the button says for a moment once confirmed, such as "Archived". Left out, it keeps its label. */
  doneLabel?: string;
  /** How fast the fill empties when let go early, as a share of the time it took to fill: 0.1 to 1. */
  release?: number;
  children?: ReactNode;
}
