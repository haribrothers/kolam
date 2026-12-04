"use client";

import {
  type ChangeEvent,
  cloneElement,
  type FocusEvent,
  isValidElement,
  type ReactElement,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { Label } from "../label";
import { type FieldControlProps, type FieldProps, fieldStyles } from "./styles";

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
 * Label, control, help text and error, wired together: id, aria-describedby and aria-invalid.
 * Radix has no field primitive; the label is the Radix Label.
 */
export function Field({
  label,
  description,
  error,
  required = false,
  orientation,
  className,
  children,
  onBlur,
  onChange,
  ...props
}: FieldProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const child = isValidElement(children) ? (children as ReactElement<FieldControlProps>) : null;
  const controlId = child?.props.id ?? `${id}control`;
  const descriptionId = `${id}description`;
  const errorId = `${id}error`;
  const disabled = Boolean(child?.props.disabled);
  const maxLength = child?.props.maxLength;
  const [typed, setTyped] = useState(() =>
    String(child?.props.value ?? child?.props.defaultValue ?? ""),
  );
  const length = child?.props.value !== undefined ? String(child.props.value).length : typed.length;

  // Errors wait until the person leaves the field or submits the form, never mid-typing.
  const [touched, setTouched] = useState(false);
  const showError = Boolean(error) && touched;
  useEffect(() => {
    const form = rootRef.current?.closest("form");
    if (!form) return;
    const markTouched = () => setTouched(true);
    form.addEventListener("submit", markTouched);
    form.addEventListener("invalid", markTouched, true);
    return () => {
      form.removeEventListener("submit", markTouched);
      form.removeEventListener("invalid", markTouched, true);
    };
  }, []);

  const describedBy =
    [
      child?.props["aria-describedby"],
      description ? descriptionId : null,
      showError ? errorId : null,
    ]
      .filter(Boolean)
      .join(" ") || undefined;
  const control = child
    ? cloneElement(child, {
        id: controlId,
        "aria-describedby": describedBy,
        "aria-invalid": showError ? true : child.props["aria-invalid"],
        "aria-required": required ? true : child.props["aria-required"],
      })
    : children;
  const styles = fieldStyles({ orientation });

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only listens for focus leaving the field and for typing in its control
    <div
      ref={rootRef}
      data-slot="field"
      data-orientation={orientation ?? "vertical"}
      data-invalid={showError ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      className={styles.root({ className })}
      onBlur={(event: FocusEvent<HTMLDivElement>) => {
        onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setTouched(true);
      }}
      onChange={(event: ChangeEvent<HTMLDivElement>) => {
        onChange?.(event);
        const target = event.target as unknown as { value?: unknown };
        if (typeof target.value === "string") setTyped(target.value);
      }}
      {...props}
    >
      <Label htmlFor={controlId} required={required} disabled={disabled} className={styles.label()}>
        {label}
      </Label>
      <div className={styles.control()}>
        {control}
        {description || maxLength !== undefined ? (
          <div className={styles.meta()}>
            {description ? (
              <p id={descriptionId} className={styles.description()}>
                {description}
              </p>
            ) : null}
            {maxLength !== undefined ? (
              <span data-slot="field-counter" className={styles.counter()}>
                {length}/{maxLength}
              </span>
            ) : null}
          </div>
        ) : null}
        {showError ? (
          <div id={errorId} className={styles.error()}>
            <ErrorIcon />
            {error}
          </div>
        ) : null}
      </div>
    </div>
  );
}
