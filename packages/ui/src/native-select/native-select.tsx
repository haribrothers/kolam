"use client";

import { useId, useState } from "react";
import { type NativeSelectProps, nativeSelectStyles } from "./styles";

/**
 * The browser's own select, styled to match the other fields. It needs no JavaScript to work or
 * to submit, so it suits long, plain lists and forms that must work before the page hydrates.
 */
export function NativeSelect({
  size,
  invalid,
  errorMessage,
  className,
  children,
  onInvalid,
  onChange,
  "aria-describedby": ariaDescribedBy,
  ...props
}: NativeSelectProps) {
  const errorId = useId();
  // A required select submitted empty shows the error message in place of the browser's bubble.
  const [failed, setFailed] = useState(false);
  const showError = (invalid || failed) && errorMessage != null;
  const styles = nativeSelectStyles({ size });

  return (
    <div data-slot="native-select" className={styles.root({ className })}>
      <div className={styles.control()}>
        <select
          {...props}
          data-slot="native-select-control"
          className={styles.select()}
          aria-invalid={invalid || failed || undefined}
          aria-describedby={
            [ariaDescribedBy, showError ? errorId : undefined].filter(Boolean).join(" ") ||
            undefined
          }
          onInvalid={(event) => {
            onInvalid?.(event);
            if (errorMessage == null) return;
            event.preventDefault();
            setFailed(true);
            if (!focusTaken) {
              focusTaken = true;
              event.currentTarget.focus();
              queueMicrotask(() => {
                focusTaken = false;
              });
            }
          }}
          onChange={(event) => {
            onChange?.(event);
            if (event.currentTarget.validity.valid) setFailed(false);
          }}
        >
          {children}
        </select>
        <span className={styles.chevron()}>
          <ChevronIcon />
        </span>
      </div>
      {showError ? (
        <p id={errorId} data-slot="native-select-error" className={styles.error()}>
          <ErrorIcon />
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}

/** Only the first invalid control of one form check takes focus, as the browser does. */
let focusTaken = false;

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
