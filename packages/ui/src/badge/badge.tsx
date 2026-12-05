"use client";

import { type BadgeProps, badgeStyles, textOf } from "./styles";

/** A short label for a status, a count or a category. Only a removable badge is focusable. */
export function Badge({
  variant,
  size,
  dot = false,
  onRemove,
  className,
  children,
  ...props
}: BadgeProps) {
  const styles = badgeStyles({ variant, size });
  const text = textOf(children);
  return (
    <span data-slot="badge" className={styles.root({ className })} {...props}>
      {dot ? <span data-slot="badge-dot" aria-hidden="true" className={styles.dot()} /> : null}
      <span className={styles.label()}>{children}</span>
      {onRemove ? (
        <button
          type="button"
          data-slot="badge-remove"
          aria-label={text ? `Remove ${text}` : "Remove"}
          className={styles.remove()}
          onClick={onRemove}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      ) : null}
    </span>
  );
}
