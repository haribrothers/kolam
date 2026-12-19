import type { ReactElement } from "react";
import { type EmptyStateProps, emptyStateStyles } from "./styles";

const styles = emptyStateStyles();
const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  viewBox: "0 0 24 24",
} as const;

const icons: Record<NonNullable<EmptyStateProps["variant"]>, ReactElement> = {
  "first-use": (
    <svg {...stroke} aria-hidden="true">
      <path d="M3 13l2.5-7.5A2 2 0 0 1 7.4 4h9.2a2 2 0 0 1 1.9 1.5L21 13v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M3 13h5l1.5 2.5h5L16 13h5" />
    </svg>
  ),
  "no-results": (
    <svg {...stroke} aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </svg>
  ),
  error: (
    <svg {...stroke} aria-hidden="true">
      <path d="M10.3 4.2L2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z" />
      <path d="M12 10v4M12 17h.01" />
    </svg>
  ),
  "no-access": (
    <svg {...stroke} aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  ),
};

/**
 * What a view shows when it has nothing in it: why it is empty and what to do next, centred, at
 * most 360 px wide. The main action comes before any other control, so it is the first Tab stop.
 */
export function EmptyState({
  icon,
  art,
  title,
  headingLevel,
  description,
  action,
  variant = "first-use",
  className,
  children,
  ...props
}: EmptyStateProps) {
  const Title = headingLevel ? (`h${headingLevel}` as const) : "p";
  return (
    <div
      data-slot="empty-state"
      data-variant={variant}
      className={styles.root({ className })}
      {...props}
    >
      {art ? (
        <div data-slot="empty-state-art" className={styles.art()}>
          {art}
        </div>
      ) : (
        <div data-slot="empty-state-icon" aria-hidden="true" className={styles.icon()}>
          {icon ?? icons[variant]}
        </div>
      )}
      <Title data-slot="empty-state-title" className={styles.title()}>
        {title}
      </Title>
      {description ? (
        <p data-slot="empty-state-description" className={styles.description()}>
          {description}
        </p>
      ) : null}
      {action || children ? (
        <div data-slot="empty-state-actions" className={styles.actions()}>
          {action}
          {children}
        </div>
      ) : null}
    </div>
  );
}
