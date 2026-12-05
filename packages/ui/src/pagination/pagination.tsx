"use client";

import { type ReactNode, useId } from "react";
import { Select, SelectItem } from "../select";
import { type PaginationProps, pageItems, paginationStyles } from "./styles";

const styles = paginationStyles();

/**
 * Moves between pages of results. Every control is a Tab stop and the current page has
 * aria-current="page". With `getHref` the pages are real links that work without JavaScript.
 */
export function Pagination({
  page,
  pageCount,
  onPageChange,
  getHref,
  variant = "numbered",
  siblingCount = 1,
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
  className,
  "aria-label": ariaLabel = "Pagination",
  ...props
}: PaginationProps) {
  const pageSizeLabel = useId();
  const last = Math.max(1, pageCount);
  const current = Math.min(Math.max(1, page), last);

  const control = (
    target: number,
    label: string | undefined,
    content: ReactNode,
    extra?: string,
  ) => {
    const disabled = target < 1 || target > last;
    const isCurrent = target === current && label === undefined;
    const className = styles.control({
      class: [isCurrent && styles.current(), extra],
    });
    if (getHref) {
      return disabled ? (
        // A link with nowhere to go: still read as a link, marked unavailable, not a Tab stop.
        // biome-ignore lint/a11y/useValidAnchor: a disabled pagination link has no address
        <a role="link" aria-label={label} aria-disabled="true" className={className}>
          {content}
        </a>
      ) : (
        <a
          href={getHref(target)}
          aria-label={label}
          aria-current={isCurrent ? "page" : undefined}
          className={className}
          onClick={onPageChange ? () => onPageChange(target) : undefined}
        >
          {content}
        </a>
      );
    }
    return (
      <button
        type="button"
        aria-label={label}
        aria-current={isCurrent ? "page" : undefined}
        disabled={disabled}
        className={className}
        onClick={() => {
          if (!isCurrent) onPageChange?.(target);
        }}
      >
        {content}
      </button>
    );
  };

  return (
    <nav
      aria-label={ariaLabel}
      data-slot="pagination"
      data-variant={variant}
      className={styles.root({ className })}
      {...props}
    >
      {variant === "compact" ? (
        <div className={styles.list()}>
          {control(current - 1, "Previous page", <ChevronLeftIcon />, styles.outlined())}
          <span aria-live="polite" className={styles.status()}>
            {`Page ${current} of ${last}`}
          </span>
          {control(current + 1, "Next page", <ChevronRightIcon />, styles.outlined())}
        </div>
      ) : (
        <ul className={styles.list()}>
          <li>{control(current - 1, "Previous page", <ChevronLeftIcon />)}</li>
          {pageItems(current, last, siblingCount).map((item, index) =>
            item === "ellipsis" ? (
              // Two ellipses at most: one before the current page and one after it.
              <li key={index < 3 ? "ellipsis-start" : "ellipsis-end"}>
                <span aria-hidden="true" className={styles.ellipsis()}>
                  …
                </span>
              </li>
            ) : (
              <li key={item}>{control(item, undefined, item)}</li>
            ),
          )}
          <li>{control(current + 1, "Next page", <ChevronRightIcon />)}</li>
        </ul>
      )}
      {pageSizeOptions && pageSizeOptions.length > 0 ? (
        <div className={styles.pageSize()}>
          <span id={pageSizeLabel}>Rows per page</span>
          <Select
            size="sm"
            aria-labelledby={pageSizeLabel}
            value={pageSize === undefined ? undefined : String(pageSize)}
            onValueChange={(next) => onPageSizeChange?.(Number(next))}
            className="w-20"
          >
            {pageSizeOptions.map((option) => (
              <SelectItem key={option} value={String(option)}>
                {String(option)}
              </SelectItem>
            ))}
          </Select>
        </div>
      ) : null}
    </nav>
  );
}

function ChevronLeftIcon() {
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
      <path d="M15 6l-6 6 6 6" />
    </svg>
  );
}

function ChevronRightIcon() {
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
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}
