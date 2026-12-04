"use client";

import { Select as RadixSelect } from "radix-ui";
import {
  Children,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useId,
  useRef,
  useSyncExternalStore,
} from "react";
import {
  type SelectGroupProps,
  type SelectItemProps,
  type SelectProps,
  type SelectSeparatorProps,
  selectStyles,
  useFailedCheck,
} from "./styles";

const styles = selectStyles();

const phoneQuery = "(max-width: 639px)";

/** Whether the screen is under 640 px wide, where the popup opens as a bottom drawer. */
function useIsPhone() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia?.(phoneQuery);
      query?.addEventListener("change", onChange);
      return () => query?.removeEventListener("change", onChange);
    },
    () => window.matchMedia?.(phoneQuery).matches ?? false,
    () => false,
  );
}

/** Picks one option from a list in a popup. Under 640 px the popup opens as a bottom drawer. */
export function Select({
  value,
  defaultValue,
  onValueChange,
  placeholder,
  size,
  invalid,
  errorMessage,
  disabled,
  required,
  name,
  form,
  id,
  open,
  defaultOpen,
  onOpenChange,
  container,
  className,
  children,
  asChild = false,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  ...data
}: SelectProps & {
  /** Uses the first child element as the trigger, such as `<Button variant="outline" />`. */
  asChild?: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const errorId = useId();
  const [failed, reset] = useFailedCheck(rootRef, "[role=combobox]");
  const showError = (invalid || failed) && errorMessage != null;
  const isPhone = useIsPhone();
  const { root, trigger } = selectStyles({ size });

  let customTrigger: ReactElement<{ children?: ReactNode }> | undefined;
  let items: ReactNode = children;
  if (asChild) {
    const [first, ...rest] = Children.toArray(children);
    if (isValidElement<{ children?: ReactNode }>(first)) {
      customTrigger = first;
      items = rest;
    }
  }
  const triggerContent = (
    <>
      <span className={styles.value()}>
        <RadixSelect.Value placeholder={placeholder} />
      </span>
      <RadixSelect.Icon className={styles.icon()}>
        <ChevronIcon />
      </RadixSelect.Icon>
    </>
  );

  return (
    <div ref={rootRef} data-slot="select" className={root({ className })}>
      <RadixSelect.Root
        value={value}
        defaultValue={defaultValue}
        onValueChange={(next) => {
          reset();
          onValueChange?.(next);
        }}
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange}
        disabled={disabled}
        required={required}
        name={name}
        form={form}
      >
        <RadixSelect.Trigger
          id={id}
          data-slot="select-trigger"
          asChild={customTrigger !== undefined}
          className={customTrigger ? "gap-2" : trigger()}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={
            [ariaDescribedBy, showError ? errorId : undefined].filter(Boolean).join(" ") ||
            undefined
          }
          aria-invalid={invalid || failed || undefined}
          {...data}
        >
          {customTrigger ? cloneElement(customTrigger, undefined, triggerContent) : triggerContent}
        </RadixSelect.Trigger>
        <RadixSelect.Portal container={container ?? undefined}>
          <RadixSelect.Content
            data-slot="select-popup"
            position={isPhone ? "item-aligned" : "popper"}
            align="start"
            sideOffset={4}
            className={styles.popup({
              class:
                "min-w-(--radix-select-trigger-width) max-w-(--radix-select-content-available-width) max-h-(--radix-select-content-available-height)",
            })}
          >
            <RadixSelect.Viewport className={styles.list()}>{items}</RadixSelect.Viewport>
          </RadixSelect.Content>
        </RadixSelect.Portal>
      </RadixSelect.Root>
      {showError ? (
        <p id={errorId} data-slot="select-error" className={styles.error()}>
          <ErrorIcon />
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}

/** One option. Its children are the label shown in the list and, once chosen, in the trigger. */
export function SelectItem({ value, children, description, disabled, className }: SelectItemProps) {
  return (
    <RadixSelect.Item
      value={value}
      disabled={disabled}
      data-slot="select-item"
      className={styles.item({ className })}
    >
      <RadixSelect.ItemIndicator className={styles.indicator()}>
        <CheckIcon />
      </RadixSelect.ItemIndicator>
      <span className={styles.itemBody()}>
        <RadixSelect.ItemText>{children}</RadixSelect.ItemText>
        {description ? <span className={styles.itemDescription()}>{description}</span> : null}
      </span>
    </RadixSelect.Item>
  );
}

/** Items under a heading. */
export function SelectGroup({ label, children, className }: SelectGroupProps) {
  return (
    <RadixSelect.Group className={className}>
      <RadixSelect.Label className={styles.groupLabel()}>{label}</RadixSelect.Label>
      {children}
    </RadixSelect.Group>
  );
}

/** A line between items or groups. */
export function SelectSeparator({ className }: SelectSeparatorProps) {
  return <RadixSelect.Separator className={styles.separator({ className })} />;
}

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

function CheckIcon() {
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
      <path d="M5 12l5 5 9-11" />
    </svg>
  );
}

function ErrorIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M15 9l-6 6M9 9l6 6" />
    </svg>
  );
}
