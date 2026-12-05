"use client";

import { DropdownMenu, DropdownMenuItem } from "../dropdown-menu";
import { type BreadcrumbItem, type BreadcrumbProps, breadcrumbStyles } from "./styles";

const styles = breadcrumbStyles();

/**
 * Shows where the page sits and links back up the path. The last item is the current page: plain
 * text with aria-current="page". Each link is a Tab stop; a collapsed path opens its hidden levels
 * from the ellipsis as a menu of links.
 */
export function Breadcrumb({
  items,
  maxItems,
  container,
  className,
  "aria-label": ariaLabel = "Breadcrumb",
  ...props
}: BreadcrumbProps) {
  const collapse = maxItems !== undefined && maxItems >= 2 && items.length > maxItems;
  const tail = collapse ? items.slice(items.length - (maxItems - 1)) : items.slice(1);
  const hidden = collapse ? items.slice(1, items.length - (maxItems - 1)) : [];
  const first = items[0];

  return (
    <nav
      aria-label={ariaLabel}
      data-slot="breadcrumb"
      className={styles.root({ className })}
      {...props}
    >
      <ol className={styles.list()}>
        {first ? (
          <Level item={first} current={items.length === 1} last={items.length === 1} />
        ) : null}
        {hidden.length > 0 ? (
          <li className={styles.item()}>
            <DropdownMenu
              container={container}
              trigger={
                <button type="button" aria-label="Show hidden levels" className={styles.ellipsis()}>
                  <EllipsisIcon />
                </button>
              }
            >
              {hidden.map((item) => (
                <DropdownMenuItem key={`${item.label}-${item.href}`} href={item.href}>
                  {item.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenu>
            <Separator />
          </li>
        ) : null}
        {tail.map((item, index) => {
          const last = index === tail.length - 1;
          return (
            <Level key={`${item.label}-${item.href}`} item={item} current={last} last={last} />
          );
        })}
      </ol>
    </nav>
  );
}

function Level({ item, current, last }: { item: BreadcrumbItem; current: boolean; last: boolean }) {
  return (
    <li className={styles.item()}>
      {current || item.href === undefined ? (
        <span
          aria-current={current ? "page" : undefined}
          className={
            current ? styles.current() : styles.link({ class: "hover:text-muted-foreground" })
          }
        >
          {item.label}
        </span>
      ) : (
        <a href={item.href} className={styles.link()}>
          {item.label}
        </a>
      )}
      {last ? null : <Separator />}
    </li>
  );
}

function Separator() {
  return (
    <span aria-hidden="true" data-slot="breadcrumb-separator" className={styles.separator()}>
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
    </span>
  );
}

function EllipsisIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M5 12h.01M12 12h.01M19 12h.01" />
    </svg>
  );
}
