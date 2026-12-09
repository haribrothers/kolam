"use client";

import { unstable_OneTimePasswordField as OneTimePasswordField } from "radix-ui";
import { Fragment, useId, useRef, useState } from "react";
import {
  type InputOtpProps,
  inputOtpStyles,
  patternTypes,
  separatorAfter,
  useCharacterEnter,
} from "./styles";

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
 * A one-time code split into boxes. Typing moves forward, Backspace moves back, arrows move
 * between boxes, and pasting the code fills every box. The first box offers the code a phone
 * received (autocomplete="one-time-code").
 */
export function InputOtp({
  length = 6,
  value,
  defaultValue = "",
  onValueChange,
  onComplete,
  pattern = "digits",
  size,
  invalid,
  error,
  disabled,
  name,
  autoFocus,
  id,
  className,
  "aria-describedby": describedBy,
  ...props
}: InputOtpProps) {
  const autoId = useId();
  const errorId = `${autoId}-error`;
  const [uncontrolled, setUncontrolled] = useState(defaultValue);
  const current = value ?? uncontrolled;
  const completed = useRef(current.length === length ? current : "");
  const styles = inputOtpStyles({ size });
  const isInvalid = invalid || Boolean(error);
  const descriptions = [describedBy, error ? errorId : undefined].filter(Boolean).join(" ");
  const split = separatorAfter(length);
  const enterRef = useCharacterEnter(current);

  const change = (next: string) => {
    setUncontrolled(next);
    onValueChange?.(next);
    if (next.length === length && next !== completed.current) {
      completed.current = next;
      onComplete?.(next);
    } else if (next.length < length) {
      completed.current = "";
    }
  };

  return (
    <div ref={enterRef} className={styles.wrapper({ className })}>
      <OneTimePasswordField.Root
        {...props}
        value={current}
        onValueChange={change}
        validationType={patternTypes[pattern]}
        disabled={disabled}
        name={name}
        autoFocus={autoFocus}
        aria-describedby={descriptions || undefined}
        data-slot="input-otp"
        className={styles.root()}
      >
        {Array.from({ length }, (_, index) => (
          <Fragment key={index}>
            <OneTimePasswordField.Input
              id={index === 0 ? id : undefined}
              aria-label={`Character ${index + 1} of ${length}`}
              aria-invalid={isInvalid || undefined}
              aria-describedby={descriptions || undefined}
              data-slot="input-otp-slot"
              className={styles.slot()}
            />
            {index === split ? <span aria-hidden="true" className={styles.separator()} /> : null}
          </Fragment>
        ))}
        <OneTimePasswordField.HiddenInput />
      </OneTimePasswordField.Root>
      {error ? (
        <p id={errorId} className={styles.error()}>
          <ErrorIcon />
          {error}
        </p>
      ) : null}
    </div>
  );
}
