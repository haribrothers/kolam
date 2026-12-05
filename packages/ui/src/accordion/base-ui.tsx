"use client";

import { Accordion as BaseAccordion } from "@base-ui/react/accordion";
import { useState } from "react";
import {
  type AccordionContentProps,
  type AccordionItemProps,
  type AccordionProps,
  type AccordionTriggerProps,
  accordionStyles,
  moveBetweenTriggers,
  toOpenList,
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
  const [uncontrolled, setUncontrolled] = useState<string[]>(() => toOpenList(defaultValue) ?? []);
  const open = toOpenList(value) ?? uncontrolled;
  return (
    <BaseAccordion.Root
      data-slot="accordion"
      multiple={type === "multiple"}
      value={open}
      disabled={disabled}
      onValueChange={(next) => {
        let list = (next as string[]).filter((item) => typeof item === "string");
        if (type === "single") {
          if (list.length === 0 && !collapsible) return;
          list = list.slice(-1);
        }
        setUncontrolled(list);
        onValueChange?.(type === "single" ? (list[0] ?? "") : list);
      }}
      onKeyDown={moveBetweenTriggers}
      className={styles.root({ className })}
    >
      {children}
    </BaseAccordion.Root>
  );
}

/** One section: a trigger and the content it shows. */
export function AccordionItem({ value, disabled, className, children }: AccordionItemProps) {
  return (
    <BaseAccordion.Item
      value={value}
      disabled={disabled}
      data-slot="accordion-item"
      className={styles.item({ className })}
    >
      {children}
    </BaseAccordion.Item>
  );
}

/** The heading button that opens and closes its section. */
export function AccordionTrigger({ className, children, ...data }: AccordionTriggerProps) {
  return (
    <BaseAccordion.Header className={styles.header()}>
      <BaseAccordion.Trigger
        {...data}
        data-slot="accordion-trigger"
        className={styles.trigger({ className })}
      >
        {children}
        <span className={styles.chevron()}>
          <ChevronIcon />
        </span>
      </BaseAccordion.Trigger>
    </BaseAccordion.Header>
  );
}

/** What the section shows when open. */
export function AccordionContent({ className, children }: AccordionContentProps) {
  return (
    <BaseAccordion.Panel data-slot="accordion-content" className={styles.panel()}>
      <div className={styles.inner({ className })}>{children}</div>
    </BaseAccordion.Panel>
  );
}
