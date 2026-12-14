import type { ReactNode } from "react";
import { tv } from "tailwind-variants";
import {
  controlHeight,
  disabledControl,
  fieldFocus,
  fieldSurface,
  focusRing,
  touchHitArea,
  touchTarget,
} from "../../system/control";

export const questionnaireStyles = tv({
  slots: {
    root: "flex w-full min-w-0 max-w-140 flex-col gap-4 rounded-card border border-border bg-surface p-4 text-foreground sm:min-w-90",
    header: "flex items-center justify-between gap-3",
    progress: "text-muted-foreground text-xs",
    skip: [
      "relative cursor-pointer rounded-badge px-1 text-muted-foreground text-xs hover:text-foreground",
      focusRing,
      touchHitArea,
    ],
    prompt: "font-semibold text-lg leading-snug",
    description: "-mt-2 text-muted-foreground text-sm",
    options: "flex flex-col gap-2",
    option: [
      "group flex w-full cursor-pointer items-start gap-3 rounded-control border-[length:var(--border-width-surface,1px)] border-[color:var(--border-color-surface,var(--border))] bg-surface px-3 py-2.5 text-start",
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-hover",
      "aria-checked:border-primary aria-checked:shadow-[shadow:var(--questionnaire-checked-shadow,inset_0_0_0_1px_var(--primary))]",
      focusRing,
    ],
    indicator:
      "mt-0.5 flex size-4.5 shrink-0 items-center justify-center border-[length:var(--border-width-control,1px)] border-[color:var(--border-color-control,var(--input))] bg-surface text-primary-foreground",
    radio:
      "rounded-full group-aria-checked:border-[length:var(--questionnaire-radio-checked-border-width,5px)] group-aria-checked:border-primary",
    checkbox:
      "rounded-badge group-aria-checked:border-primary group-aria-checked:bg-primary [&_svg]:size-3.5",
    optionText: "flex min-w-0 flex-col",
    optionLabel: "font-medium text-sm",
    optionDetail: "text-muted-foreground text-xs",
    textarea: [
      fieldSurface,
      "min-h-20 w-full resize-y px-3 py-2 text-foreground text-sm",
      "placeholder:text-placeholder",
      fieldFocus,
    ],
    footer: "flex items-center justify-end gap-2",
    button: [
      "inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-control px-4 font-medium text-sm",
      "transition-colors duration-(--duration-fast) ease-standard [&_svg]:size-icon-sm [&_svg]:shrink-0",
      controlHeight.md,
      touchTarget,
      focusRing,
      disabledControl,
    ],
    back: "bg-transparent text-foreground hover:bg-hover active:bg-hover",
    next: "bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-hover",
  },
});

export interface QuestionnaireQuestion {
  id: string;
  prompt: string;
  description?: string;
  type: "single" | "multiple" | "text";
  options?: { value: string; label: string; detail?: string }[];
  /** Lets the person go on without answering. */
  optional?: boolean;
  /** Hint text in an empty free-text answer. */
  placeholder?: string;
}

export interface QuestionnaireProps {
  /** The questions, asked one at a time in this order. */
  questions: QuestionnaireQuestion[];
  /** Called on Finish with every answer by question id; skipped questions are null. */
  onComplete: (answers: Record<string, unknown>) => void;
  /** Answers so far, by question id: a value, an array of values, or text. */
  defaultAnswers?: Record<string, unknown>;
  /** The question to start on, counted from 0. */
  defaultStep?: number;
  /** Shown in place of the questions after Finish. */
  children?: ReactNode;
  className?: string;
  "aria-label"?: string;
}
