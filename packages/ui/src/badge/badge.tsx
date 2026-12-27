"use client";

import { Icon } from "../icon";
import { type BadgeProps, badgeStyles, textOf } from "./styles";

/** A short label for a status, a count or a category. Only a removable badge is focusable. */
export function Badge({
  variant,
  size,
  dot = false,
  truncate = false,
  onRemove,
  className,
  children,
  ...props
}: BadgeProps) {
  const styles = badgeStyles({ variant, size, truncate });
  const text = textOf(children);
  return (
    <span
      data-slot="badge"
      title={truncate && text ? text : undefined}
      className={styles.root({ className })}
      {...props}
    >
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
          <Icon name="x" strokeWidth={3} />
        </button>
      ) : null}
    </span>
  );
}
