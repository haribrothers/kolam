"use client";

import { Collapsible as BaseCollapsible } from "@base-ui/react/collapsible";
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
    <BaseCollapsible.Root
      data-slot="collapsible"
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(next) => onOpenChange?.(next)}
      disabled={disabled}
      className={styles.root({ className })}
    >
      {children}
    </BaseCollapsible.Root>
  );
}

/** The button that shows and hides the content; aria-expanded carries the state. */
export function CollapsibleTrigger({ className, children, ...props }: CollapsibleTriggerProps) {
  return (
    <BaseCollapsible.Trigger
      {...props}
      data-slot="collapsible-trigger"
      className={styles.trigger({ iconOnly: children == null || children === false, className })}
    >
      {children}
      <span className={styles.chevron()}>
        <ChevronIcon />
      </span>
    </BaseCollapsible.Trigger>
  );
}

/** What the collapsible shows when open. */
export function CollapsibleContent({ className, children }: CollapsibleContentProps) {
  return (
    <BaseCollapsible.Panel data-slot="collapsible-content" className={styles.panel()}>
      <div className={styles.inner({ className })}>{children}</div>
    </BaseCollapsible.Panel>
  );
}
