"use client";

import { Checkbox as RadixCheckbox } from "radix-ui";
import { useId } from "react";
import { type CheckboxProps, checkboxStyles } from "./styles";

function Marks({ check, dash }: { check: string; dash: string }) {
  return (
    <>
      <svg
        className={check}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} />
      </svg>
      <svg
        className={dash}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M6 12h12" />
      </svg>
    </>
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
      <path d="M9 9l6 6M15 9l-6 6" />
    </svg>
  );
}

/** Turns one option on or off, or shows a parent row as partly ticked. Space toggles it. */
export function Checkbox({
  checked,
  defaultChecked,
  onCheckedChange,
  invalid,
  error,
  label,
  description,
  variant,
  className,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  ...props
}: CheckboxProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const controlId = props.id ?? `${id}-control`;
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;
  const styles = checkboxStyles({ variant });
  const describedByIds =
    [description ? descriptionId : describedBy, error ? errorId : undefined]
      .filter(Boolean)
      .join(" ") || undefined;
  const control = (
    <RadixCheckbox.Root
      {...props}
      id={controlId}
      checked={checked}
      defaultChecked={defaultChecked}
      onCheckedChange={(next) => onCheckedChange?.(next === true)}
      aria-invalid={invalid || Boolean(error) || undefined}
      aria-labelledby={label ? labelId : labelledBy}
      aria-describedby={describedByIds}
      data-slot="checkbox"
      className={styles.root({ className: label ? undefined : className })}
    >
      <RadixCheckbox.Indicator forceMount className={styles.indicator()}>
        <Marks check={styles.check()} dash={styles.dash()} />
      </RadixCheckbox.Indicator>
    </RadixCheckbox.Root>
  );
  const field = label ? (
    // The label's for points at the checkbox button too, so its description reads as part of a
    // disabled control when the checkbox is disabled, as the label already does.
    <label
      htmlFor={controlId}
      className={styles.field({ className })}
      data-disabled={props.disabled || undefined}
    >
      {control}
      <span className={styles.text()}>
        <span id={labelId} className={styles.label()}>
          {label}
        </span>
        {description ? (
          <span id={descriptionId} className={styles.description()}>
            {description}
          </span>
        ) : null}
      </span>
    </label>
  ) : (
    control
  );
  // The error sits beside the field, so the box keeps its place in the tree (and its focus).
  return (
    <>
      {field}
      {error ? (
        <p id={errorId} className={styles.error()}>
          <ErrorIcon />
          {error}
        </p>
      ) : null}
    </>
  );
}
