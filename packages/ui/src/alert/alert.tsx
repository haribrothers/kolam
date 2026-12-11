"use client";

import type { ReactElement } from "react";
import { Icon } from "../../lib/icon/icon";
import { type AlertProps, alertStyles } from "./styles";

const icons: Record<NonNullable<AlertProps["variant"]>, ReactElement> = {
  info: <Icon name="info" />,
  accent: <Icon name="sparkles" />,
  success: <Icon name="circle-check" />,
  warning: <Icon name="alert-triangle" />,
  danger: <Icon name="circle-x" />,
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
          <Icon name="x" />
        </button>
      ) : null}
    </div>
  );
}
