"use client";

import type { ReactElement } from "react";
import { type AlertProps, alertStyles } from "./styles";

const icon = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  viewBox: "0 0 24 24",
} as const;

const icons: Record<NonNullable<AlertProps["variant"]>, ReactElement> = {
  info: (
    <svg {...icon} strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </svg>
  ),
  accent: (
    <svg {...icon} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l2.1 5.9L20 11l-5.9 2.1L12 19l-2.1-5.9L4 11l5.9-2.1z" />
    </svg>
  ),
  success: (
    <svg {...icon} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.5l2.5 2.5L16 9.5" />
    </svg>
  ),
  warning: (
    <svg {...icon} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10.3 4.2L2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z" />
      <path d="M12 10v4M12 17h.01" />
    </svg>
  ),
  danger: (
    <svg {...icon} strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M15 9l-6 6M9 9l6 6" />
    </svg>
  ),
};

/**
 * A message in the page about something that needs attention: an icon, a title, a description
 * and an optional action. It is static (no role) unless `urgent`.
 */
export function Alert({
  variant = "info",
  urgent = false,
  title,
  action,
  onDismiss,
  className,
  children,
  ...props
}: AlertProps) {
  const styles = alertStyles({ variant });
  return (
    <div
      data-slot="alert"
      data-variant={variant}
      role={urgent ? "alert" : undefined}
      className={styles.root({ className })}
      {...props}
    >
      <span data-slot="alert-icon" className={styles.icon()}>
        {icons[variant]}
      </span>
      <div className={styles.body()}>
        {title ? (
          <div data-slot="alert-title" className={styles.title()}>
            {title}
          </div>
        ) : null}
        {children ? (
          <div data-slot="alert-description" className={styles.description()}>
            {children}
          </div>
        ) : null}
        {action ? <div className={styles.action()}>{action}</div> : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          data-slot="alert-dismiss"
          aria-label="Dismiss"
          className={styles.dismiss()}
          onClick={onDismiss}
        >
          <svg {...icon} strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      ) : null}
    </div>
  );
}
