import type { ReactNode } from "react";
import { tv } from "tailwind-variants";
import { focusRing, touchTarget } from "../../system/control";
import { expandDuration } from "../../system/motion";

/**
 * One section that shows and hides. Its height and opacity animate over --expand-duration
 * (--duration-base); with reduced motion the height changes at once and the content fades in at
 * --duration-fast. Base UI animates the measured panel height; Radix keeps the
 * content mounted and animates a one-row grid from 0fr to 1fr inside it (Radix measures the
 * content element itself, which would cut a transition there short), so both look the same.
 */
export const collapsibleStyles = tv({
  slots: {
    root: "flex w-full flex-col",
    // The space above the content sits inside the part that opens and closes, so a closed
    // collapsible takes no room below its trigger whether its content stays mounted or not.
    inner: "pt-2",
    trigger: [
      "group/trigger inline-flex min-h-8 cursor-pointer select-none items-center justify-between gap-2 rounded-control px-2 text-start font-medium text-foreground text-sm",
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-hover",
      "disabled:cursor-default disabled:opacity-(--opacity-disabled) data-disabled:cursor-default data-disabled:opacity-(--opacity-disabled)",
      focusRing,
      touchTarget,
    ],
    chevron: [
      "flex size-icon-md shrink-0 text-muted-foreground [&_svg]:size-full",
      "transition-transform ease-standard motion-reduce:transition-none",
      expandDuration,
      "group-aria-expanded/trigger:rotate-180",
    ],
    panel: [
      "h-(--collapsible-panel-height) overflow-hidden",
      "transition-[height,opacity] ease-standard",
      expandDuration,
      "motion-reduce:transition-opacity motion-reduce:duration-(--duration-fast)",
      "data-ending-style:h-0 data-starting-style:h-0 data-ending-style:opacity-0 data-starting-style:opacity-0",
    ],
    content: "group/content",
    motion: [
      "grid grid-rows-[1fr]",
      "transition-[grid-template-rows,opacity,visibility] ease-standard",
      expandDuration,
      "motion-reduce:transition-opacity motion-reduce:duration-(--duration-fast)",
      "group-data-[state=closed]/content:invisible group-data-[state=closed]/content:grid-rows-[0fr] group-data-[state=closed]/content:opacity-0",
    ],
    body: "min-h-0 overflow-hidden",
  },
  variants: {
    // A trigger with no label of its own, beside text that names it, centres its chevron.
    iconOnly: { true: { trigger: "justify-center" } },
  },
});

export interface CollapsibleProps {
  /** Open or closed, when you control it. */
  open?: boolean;
  /** Open at first, when the collapsible keeps its own state. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  className?: string;
  /** A `CollapsibleTrigger` and a `CollapsibleContent`. */
  children?: ReactNode;
}

export interface CollapsibleTriggerProps {
  /**
   * Says what will show ("3 starred repos"). It stays the same open or closed; aria-expanded
   * carries the state. Leave it out for a chevron-only button with an `aria-label`.
   */
  children?: ReactNode;
  className?: string;
  "aria-label"?: string;
  /** Data attributes go to the trigger button. */
  [dataAttribute: `data-${string}`]: string | undefined;
}

export interface CollapsibleContentProps {
  children?: ReactNode;
  className?: string;
}
