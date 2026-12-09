import type { KeyboardEvent, ReactNode } from "react";
import { tv } from "tailwind-variants";
import { focusRing } from "../../system/control";
import { expandDuration } from "../../system/motion";

/**
 * Triggers are 40 px tall (48 on touch) with a chevron that turns when open. Content height and
 * opacity animate over --expand-duration (--duration-base); with reduced motion the height
 * changes at once and the content fades in at --duration-fast. Base UI animates
 * the measured panel height; Radix keeps the content mounted and animates a one-row grid from
 * 0fr to 1fr inside it (Radix measures the content element itself, which would cut a transition
 * there short), so both look the same.
 */
export const accordionStyles = tv({
  slots: {
    root: "flex w-full flex-col",
    item: "border-border border-b",
    header: "flex",
    trigger: [
      "group/trigger flex min-h-10 flex-1 cursor-pointer select-none items-center justify-between gap-3 rounded-control py-2 text-start font-medium text-foreground text-sm",
      "pointer-coarse:min-h-12",
      "disabled:cursor-default disabled:text-faint-foreground data-disabled:cursor-default data-disabled:text-faint-foreground",
      focusRing,
    ],
    chevron: [
      "flex size-icon-md shrink-0 text-muted-foreground [&_svg]:size-full",
      "transition-transform ease-standard motion-reduce:transition-none",
      expandDuration,
      "group-aria-expanded/trigger:rotate-180 group-disabled/trigger:text-faint-foreground",
    ],
    panel: [
      "h-(--accordion-panel-height) overflow-hidden text-muted-foreground text-sm",
      "transition-[height,opacity] ease-standard",
      expandDuration,
      "motion-reduce:transition-opacity motion-reduce:duration-(--duration-fast)",
      "data-ending-style:h-0 data-starting-style:h-0 data-ending-style:opacity-0 data-starting-style:opacity-0",
    ],
    content: "group/content text-muted-foreground text-sm",
    motion: [
      "grid grid-rows-[1fr]",
      "transition-[grid-template-rows,opacity,visibility] ease-standard",
      expandDuration,
      "motion-reduce:transition-opacity motion-reduce:duration-(--duration-fast)",
      "group-data-[state=closed]/content:invisible group-data-[state=closed]/content:grid-rows-[0fr] group-data-[state=closed]/content:opacity-0",
    ],
    body: "min-h-0 overflow-hidden",
    inner: "pb-3",
  },
});

export interface AccordionProps {
  /** `single` keeps one item open at a time; `multiple` lets any number stay open. */
  type: "single" | "multiple";
  /** The open item (single) or items (multiple). Use with `onValueChange` to control it. */
  value?: string | string[];
  /** The item or items open at first, when the accordion keeps its own state. */
  defaultValue?: string | string[];
  /** Called with the open item (`""` when none) or the list of open items. */
  onValueChange?: (value: string | string[]) => void;
  /** Single type only: whether the open item closes again on Enter, Space or a click. Default true. */
  collapsible?: boolean;
  disabled?: boolean;
  className?: string;
  /** `AccordionItem` elements. */
  children?: ReactNode;
}

export interface AccordionItemProps {
  /** Identifies the item in `value`. */
  value: string;
  /** Skipped by Up and Down, and can't be opened. */
  disabled?: boolean;
  className?: string;
  /** An `AccordionTrigger` and an `AccordionContent`. */
  children?: ReactNode;
}

export interface AccordionTriggerProps {
  /** Says what will show. It stays the same open or closed; aria-expanded carries the state. */
  children?: ReactNode;
  className?: string;
  /** Data attributes go to the trigger button. */
  [dataAttribute: `data-${string}`]: string | undefined;
}

export interface AccordionContentProps {
  children?: ReactNode;
  className?: string;
}

/** The value as a list of open items. */
export function toOpenList(value: string | string[] | undefined): string[] | undefined {
  if (value === undefined) return undefined;
  if (Array.isArray(value)) return value;
  return value ? [value] : [];
}

/**
 * Up and Down move focus to the previous or next enabled trigger, wrapping at the ends; Home and
 * End go to the first and last.
 */
export function moveBetweenTriggers(event: KeyboardEvent<HTMLElement>) {
  if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
  const root = event.currentTarget;
  const target = event.target as HTMLElement;
  if (target.getAttribute("data-slot") !== "accordion-trigger") return;
  const triggers = Array.from(
    root.querySelectorAll<HTMLElement>("[data-slot=accordion-trigger]"),
  ).filter(
    (trigger) =>
      trigger.closest("[data-slot=accordion]") === root &&
      !trigger.hasAttribute("disabled") &&
      !trigger.hasAttribute("data-disabled") &&
      trigger.getAttribute("aria-disabled") !== "true",
  );
  const index = triggers.indexOf(target);
  if (triggers.length === 0) return;
  const last = triggers.length - 1;
  const next =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? last
        : event.key === "ArrowDown"
          ? index >= last
            ? 0
            : index + 1
          : index <= 0
            ? last
            : index - 1;
  event.preventDefault();
  triggers[next]?.focus();
}
