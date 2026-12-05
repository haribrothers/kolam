"use client";

import { Collapsible as RadixCollapsible } from "radix-ui";
import {
  type CollapsibleContentProps,
  type CollapsibleProps,
  type CollapsibleTriggerProps,
  collapsibleStyles,
} from "./styles";

const styles = collapsibleStyles();

function ChevronIcon() {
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
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

/** One section that shows and hides. */
export function Collapsible({
  open,
  defaultOpen,
  onOpenChange,
  disabled,
  className,
  children,
}: CollapsibleProps) {
  return (
    <RadixCollapsible.Root
      data-slot="collapsible"
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      disabled={disabled}
      className={styles.root({ className })}
    >
      {children}
    </RadixCollapsible.Root>
  );
}

/** The button that shows and hides the content; aria-expanded carries the state. */
export function CollapsibleTrigger({ className, children, ...props }: CollapsibleTriggerProps) {
  return (
    <RadixCollapsible.Trigger
      {...props}
      data-slot="collapsible-trigger"
      className={styles.trigger({ iconOnly: children == null || children === false, className })}
    >
      {children}
      <span className={styles.chevron()}>
        <ChevronIcon />
      </span>
    </RadixCollapsible.Trigger>
  );
}

/**
 * What the collapsible shows when open. It stays mounted so closing can animate; while closed it
 * is hidden from view, the Tab order and assistive tech.
 */
export function CollapsibleContent({ className, children }: CollapsibleContentProps) {
  return (
    <RadixCollapsible.Content
      forceMount
      data-slot="collapsible-content"
      className={styles.content()}
    >
      <div data-slot="collapsible-motion" className={styles.motion()}>
        <div className={styles.body()}>
          <div className={styles.inner({ className })}>{children}</div>
        </div>
      </div>
    </RadixCollapsible.Content>
  );
}
