import { createElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { tv } from "tailwind-variants";

export const tooltipStyles = tv({
  slots: {
    positioner: "z-(--z-tooltip)",
    // Enters with a fade and a 4 px slide away from the trigger.
    popup: [
      "z-(--z-tooltip) flex max-w-60 items-center gap-2 rounded-badge bg-primary px-2 py-1 font-medium text-primary-foreground text-xs",
      "transition-[opacity,translate] duration-(--duration-base) ease-enter",
      "starting:opacity-0 data-starting-style:opacity-0 data-ending-style:opacity-0",
      "motion-safe:data-[side=bottom]:starting:-translate-y-1 motion-safe:data-[side=bottom]:data-starting-style:-translate-y-1",
      "motion-safe:data-[side=top]:starting:translate-y-1 motion-safe:data-[side=top]:data-starting-style:translate-y-1",
      "motion-safe:data-[side=left]:starting:translate-x-1 motion-safe:data-[side=left]:data-starting-style:translate-x-1",
      "motion-safe:data-[side=right]:starting:-translate-x-1 motion-safe:data-[side=right]:data-starting-style:-translate-x-1",
    ],
    shortcut: "font-mono font-normal text-primary-foreground/70 tracking-wide",
    // Disabled buttons get no pointer or focus events, so they sit in a focusable wrapper.
    wrapper: "inline-flex rounded-control outline-none focus-visible:shadow-focus-ring",
  },
});

export interface TooltipProps {
  /** The short label: "Copy link". Keep it plain text; tooltips are never interactive. */
  content: ReactNode;
  /** A keyboard shortcut shown after the label, such as "⌘K". */
  shortcut?: string;
  /** The side of the trigger it shows on. It flips when there is no room. */
  side?: "top" | "right" | "bottom" | "left";
  /** Milliseconds the pointer rests on the trigger before it shows. Keyboard focus shows it at once. */
  delay?: number;
  open?: boolean;
  /** Shows the tooltip at first, when it is not controlled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Where the tooltip renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  /** Classes for the tooltip itself. */
  className?: string;
  /** The trigger: one element, such as an icon button with an aria-label. */
  children: ReactElement;
}

/**
 * The element the tooltip attaches to. A disabled control gets no pointer or focus events, so it is
 * wrapped in a span that does, and that keyboard focus can reach.
 */
export function triggerElement(child: ReactNode, wrapperClass: string): ReactElement {
  if (isValidElement<{ disabled?: boolean }>(child) && !child.props.disabled) return child;
  return createElement(
    "span",
    {
      "data-slot": "tooltip-wrapper",
      tabIndex: isValidElement(child) ? 0 : undefined,
      className: wrapperClass,
    },
    child,
  );
}
