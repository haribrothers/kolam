"use client";

import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import { type KeyboardEvent, useId, useRef, useState } from "react";
import { type NumberFieldProps, numberFieldStyles } from "./styles";

function MinusIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M5 12h14" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M12 5v14M5 12h14" />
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
      <path d="M9 9l6 6M15 9l-6 6" />
    </svg>
  );
}

/**
 * A number with step buttons, limits and locale formatting. Up/Down step by one step, Shift by
 * ten, Page Up/Down by a hundred, Home/End go to the limits. Plain digits while typing; the
 * formatted number (1,200) once the field loses focus.
 */
export function NumberField({
  value,
  defaultValue,
  onValueChange,
  min,
  max,
  step = 1,
  unit,
  format,
  size,
  label,
  scrub = false,
  invalid,
  error,
  disabled,
  required,
  name,
  placeholder,
  id,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  ...props
}: NumberFieldProps) {
  const autoId = useId();
  const inputId = id ?? `${autoId}-input`;
  const unitId = `${autoId}-unit`;
  const errorId = `${autoId}-error`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [uncontrolled, setUncontrolled] = useState<number | null>(defaultValue ?? null);
  const current = value === undefined ? uncontrolled : value;
  const styles = numberFieldStyles({ size, unit: Boolean(unit) });

  const change = (next: number | null) => {
    setUncontrolled(next);
    onValueChange?.(next);
  };

  // Page Up / Page Down move a hundred steps; the primitive leaves these keys to the browser.
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "PageUp" && event.key !== "PageDown") return;
    event.preventDefault();
    const moved = (current ?? min ?? 0) + (event.key === "PageUp" ? 100 : -100) * step;
    const next = Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(min ?? -Infinity, moved));
    if (next !== current) change(next);
  };

  const describedByIds =
    [describedBy, unit ? unitId : undefined, error ? errorId : undefined]
      .filter(Boolean)
      .join(" ") || undefined;
  const labelElement = label ? (
    <label htmlFor={inputId} className={styles.label()}>
      {label}
    </label>
  ) : null;

  return (
    <BaseNumberField.Root
      {...props}
      id={inputId}
      value={current}
      onValueChange={(next) => change(next)}
      min={min}
      max={max}
      step={step}
      largeStep={step * 10}
      format={format}
      disabled={disabled}
      required={required}
      name={name}
      data-slot="number-field"
      className={styles.root({ className })}
    >
      {labelElement && scrub ? (
        <BaseNumberField.ScrubArea data-slot="number-field-scrub" className={styles.scrub()}>
          {labelElement}
        </BaseNumberField.ScrubArea>
      ) : (
        labelElement
      )}
      <BaseNumberField.Group className={styles.group()}>
        <BaseNumberField.Input
          ref={inputRef}
          placeholder={placeholder}
          aria-label={ariaLabel}
          aria-labelledby={labelledBy}
          aria-describedby={describedByIds}
          aria-invalid={invalid || Boolean(error) || undefined}
          onKeyDown={handleKeyDown}
          className={styles.input()}
        />
        {unit ? (
          // Clicking beside the number still puts the caret in the field.
          <span
            id={unitId}
            className={styles.unit()}
            onPointerDown={(event) => {
              event.preventDefault();
              inputRef.current?.focus();
            }}
          >
            {unit}
          </span>
        ) : null}
        <BaseNumberField.Decrement className={styles.button()}>
          <MinusIcon />
        </BaseNumberField.Decrement>
        <BaseNumberField.Increment className={styles.button()}>
          <PlusIcon />
        </BaseNumberField.Increment>
      </BaseNumberField.Group>
      {error ? (
        <p id={errorId} className={styles.error()}>
          <ErrorIcon />
          {error}
        </p>
      ) : null}
    </BaseNumberField.Root>
  );
}
