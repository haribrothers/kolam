"use client";

import { useEffect, useState } from "react";
import { SPINNER_DELAY, type SpinnerProps, spinKeyframes, spinnerStyles } from "./styles";

/**
 * Shows that something is loading for an unknown, short time. It waits `delay` ms (300 by
 * default) before it appears, so a load that ends sooner never shows it.
 */
export function Spinner({
  size,
  label = "Loading",
  showLabel = false,
  delay = SPINNER_DELAY,
  className,
  ...props
}: SpinnerProps) {
  const [shown, setShown] = useState(delay <= 0);

  useEffect(() => {
    if (delay <= 0) {
      setShown(true);
      return;
    }
    const timer = setTimeout(() => setShown(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  if (!shown) return null;
  const styles = spinnerStyles({ size });
  return (
    <span role="status" data-slot="spinner" className={styles.root({ className })} {...props}>
      <style href="kolam-spin" precedence="kolam">
        {spinKeyframes}
      </style>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        data-motion-essential=""
        className={styles.icon()}
      >
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
        <path
          d="M21 12a9 9 0 0 0-9-9"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <span className={showLabel ? styles.label() : "sr-only"}>{label}</span>
    </span>
  );
}
