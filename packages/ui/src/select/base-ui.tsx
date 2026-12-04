"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { type ReactElement, useId, useMemo, useRef } from "react";
import {
  collectLabels,
  type SelectGroupProps,
  type SelectItemProps,
  type SelectProps,
  type SelectSeparatorProps,
  selectStyles,
  useFailedCheck,
} from "./styles";

const styles = selectStyles();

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
  render,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  ...data
}: SelectProps & {
  /** Renders the trigger as another element, such as `render={<Button variant="outline" />}`. */
  render?: ReactElement;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const errorId = useId();
  const [failed, reset] = useFailedCheck(rootRef, "[role=combobox]");
  const showError = (invalid || failed) && errorMessage != null;
  const labels = useMemo(() => collectLabels(children), [children]);
  const { root, trigger } = selectStyles({ size });

  return (
    <div ref={rootRef} data-slot="select" className={root({ className })}>
      <BaseSelect.Root<string>
        items={labels}
        value={value === undefined ? undefined : value || null}
        defaultValue={defaultValue === undefined ? undefined : defaultValue || null}
        onValueChange={(next) => {
          reset();
          onValueChange?.(next ?? "");
        }}
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={(next) => onOpenChange?.(next)}
        disabled={disabled}
        required={required}
        name={name}
        form={form}
      >
        <BaseSelect.Trigger
          id={id}
          data-slot="select-trigger"
          render={render}
          className={render ? "gap-2" : trigger()}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={
            [ariaDescribedBy, showError ? errorId : undefined].filter(Boolean).join(" ") ||
            undefined
          }
          aria-invalid={invalid || failed || undefined}
          {...data}
        >
          <BaseSelect.Value className={styles.value()} placeholder={placeholder} />
          <BaseSelect.Icon className={styles.icon()}>
            <ChevronIcon />
          </BaseSelect.Icon>
        </BaseSelect.Trigger>
        <BaseSelect.Portal container={container ?? undefined}>
          <BaseSelect.Positioner
            className={styles.positioner()}
            alignItemWithTrigger={false}
            align="start"
            sideOffset={4}
          >
            <BaseSelect.Popup
              data-slot="select-popup"
              className={styles.popup({
                class: "min-w-(--anchor-width) max-w-(--available-width)",
              })}
            >
              <BaseSelect.List className={styles.list({ class: "max-h-(--available-height)" })}>
                {children}
              </BaseSelect.List>
            </BaseSelect.Popup>
          </BaseSelect.Positioner>
        </BaseSelect.Portal>
      </BaseSelect.Root>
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
    <BaseSelect.Item
      value={value}
      disabled={disabled}
      data-slot="select-item"
      className={styles.item({ className })}
    >
      <BaseSelect.ItemIndicator className={styles.indicator()}>
        <CheckIcon />
      </BaseSelect.ItemIndicator>
      <span className={styles.itemBody()}>
        <BaseSelect.ItemText>{children}</BaseSelect.ItemText>
        {description ? <span className={styles.itemDescription()}>{description}</span> : null}
      </span>
    </BaseSelect.Item>
  );
}

/** Items under a heading. */
export function SelectGroup({ label, children, className }: SelectGroupProps) {
  return (
    <BaseSelect.Group className={className}>
      <BaseSelect.GroupLabel className={styles.groupLabel()}>{label}</BaseSelect.GroupLabel>
      {children}
    </BaseSelect.Group>
  );
}

/** A line between items or groups. */
export function SelectSeparator({ className }: SelectSeparatorProps) {
  return <BaseSelect.Separator className={styles.separator({ className })} />;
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
