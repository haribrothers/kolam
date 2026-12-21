"use client";

import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import {
  type KeyboardEvent,
  type PointerEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Icon } from "../icon";
import { type NumberFieldProps, numberFieldStyles } from "./styles";

function MinusIcon() {
  return <Icon name="minus" />;
}

function PlusIcon() {
  return <Icon name="plus" />;
}

function ErrorIcon() {
  return <Icon name="circle-x" />;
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
  // The scrub label moves one step per --scrub-step-distance (4 px by default) of drag.
  const scrubRef = useRef<HTMLSpanElement>(null);
  const [stepDistance, setStepDistance] = useState(4);
  useLayoutEffect(() => {
    if (!scrub || !scrubRef.current) return;
    const distance = Number.parseFloat(
      getComputedStyle(scrubRef.current).getPropertyValue("--scrub-step-distance"),
    );
    if (Number.isFinite(distance) && distance > 0) setStepDistance(distance);
  }, [scrub]);

  const change = (next: number | null) => {
    setUncontrolled(next);
    onValueChange?.(next);
  };

  // A drag on the scrub label changes the value one step per --scrub-step-distance px moved,
  // counted from where the drag began, so a slow drag and a fast one land on the same value.
  const scrubbing = useRef<{ x: number; from: number; pointer: number } | null>(null);
  const onScrubDown = (event: PointerEvent<HTMLSpanElement>) => {
    if (disabled || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    scrubbing.current = { x: event.clientX, from: current ?? min ?? 0, pointer: event.pointerId };
  };
  const onScrubMove = (event: PointerEvent<HTMLSpanElement>) => {
    const drag = scrubbing.current;
    if (!drag || drag.pointer !== event.pointerId) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const moved = (event.clientX - drag.x) * (rtl ? -1 : 1);
    const steps = Math.trunc(moved / stepDistance);
    const next = Math.min(
      max ?? Number.POSITIVE_INFINITY,
      Math.max(min ?? Number.NEGATIVE_INFINITY, drag.from + steps * step),
    );
    if (next !== current) change(next);
  };
  const onScrubEnd = () => {
    scrubbing.current = null;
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
        <span
          ref={scrubRef}
          role="presentation"
          data-slot="number-field-scrub"
          onPointerDown={onScrubDown}
          onPointerMove={onScrubMove}
          onPointerUp={onScrubEnd}
          onPointerCancel={onScrubEnd}
          className={`${styles.scrub()} touch-none`}
        >
          {labelElement}
        </span>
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
