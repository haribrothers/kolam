"use client";

import { Accordion as RadixAccordion } from "radix-ui";
import {
  type AccordionContentProps,
  type AccordionItemProps,
  type AccordionProps,
  type AccordionTriggerProps,
  accordionStyles,
} from "./styles";

const styles = accordionStyles();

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

/** Stacked sections that open and close. Up and Down move between triggers. */
export function Accordion({
  type,
  value,
  defaultValue,
  onValueChange,
  collapsible = true,
  disabled,
  className,
  children,
}: AccordionProps) {
  const shared = {
    "data-slot": "accordion",
    disabled,
    className: styles.root({ className }),
    children,
  };
  if (type === "multiple") {
    const list = (v: string | string[] | undefined) =>
      v === undefined ? undefined : Array.isArray(v) ? v : v ? [v] : [];
    return (
      <RadixAccordion.Root
        {...shared}
        type="multiple"
        value={list(value)}
        defaultValue={list(defaultValue)}
        onValueChange={(next) => onValueChange?.(next)}
      />
    );
  }
  const one = (v: string | string[] | undefined) =>
    v === undefined ? undefined : Array.isArray(v) ? (v[0] ?? "") : v;
  return (
    <RadixAccordion.Root
      {...shared}
      type="single"
      collapsible={collapsible}
      value={one(value)}
      defaultValue={one(defaultValue)}
      onValueChange={(next) => onValueChange?.(next)}
    />
  );
}

/** One section: a trigger and the content it shows. */
export function AccordionItem({ value, disabled, className, children }: AccordionItemProps) {
  return (
    <RadixAccordion.Item
      value={value}
      disabled={disabled}
      data-slot="accordion-item"
      className={styles.item({ className })}
    >
      {children}
    </RadixAccordion.Item>
  );
}

/** The heading button that opens and closes its section. */
export function AccordionTrigger({ className, children, ...data }: AccordionTriggerProps) {
  return (
    <RadixAccordion.Header className={styles.header()}>
      <RadixAccordion.Trigger
        {...data}
        data-slot="accordion-trigger"
        className={styles.trigger({ className })}
      >
        {children}
        <span className={styles.chevron()}>
          <ChevronIcon />
        </span>
      </RadixAccordion.Trigger>
    </RadixAccordion.Header>
  );
}

/**
 * What the section shows when open. It stays mounted so closing can animate; while closed it is
 * hidden from view, the Tab order and assistive tech.
 */
export function AccordionContent({ className, children }: AccordionContentProps) {
  return (
    <RadixAccordion.Content forceMount data-slot="accordion-content" className={styles.content()}>
      <div data-slot="accordion-motion" className={styles.motion()}>
        <div className={styles.body()}>
          <div className={styles.inner({ className })}>{children}</div>
        </div>
      </div>
    </RadixAccordion.Content>
  );
}
