import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import { disabledControl, focusRing } from "../../system/control";

export const paginationStyles = tv({
  slots: {
    root: "flex flex-wrap items-center gap-x-4 gap-y-2",
    list: "flex items-center gap-1",
    control: [
      "inline-flex h-control-sm min-w-control-sm shrink-0 cursor-pointer select-none items-center justify-center rounded-control px-2 text-foreground text-sm tabular-nums no-underline",
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-hover",
      "pointer-coarse:min-h-touch-min pointer-coarse:min-w-touch-min",
      // Previous and next chevrons point along the reading direction; the chevron icons turn round
      // themselves in right-to-left text.
      "[&_svg]:size-icon-sm [&_svg]:shrink-0",
      focusRing,
      disabledControl,
    ],
    current:
      "border-[length:var(--button-border-width,var(--border-width-control,1px))] border-[color:var(--button-border-color,var(--border-color-control,var(--input)))] bg-[var(--button-outline-bg,var(--surface))] font-medium hover:bg-[var(--button-outline-bg,var(--surface))]",
    outlined:
      "border-[length:var(--button-border-width,var(--border-width-control,1px))] border-[color:var(--button-border-color,var(--border-color-control,var(--input)))] bg-[var(--button-outline-bg,var(--surface))] hover:bg-hover",
    ellipsis:
      "inline-flex h-control-sm min-w-control-sm items-center justify-center text-muted-foreground text-sm",
    status: "px-2 text-foreground text-sm tabular-nums",
    pageSize: "flex items-center gap-2 text-muted-foreground text-sm",
  },
});

export interface PaginationProps extends Omit<ComponentProps<"nav">, "children" | "onChange"> {
  /** The current page, counting from 1. */
  page: number;
  /** How many pages there are. */
  pageCount: number;
  /** Called with the page someone picks. Leave it out when `getHref` makes real links. */
  onPageChange?: (page: number) => void;
  /** Turns every page into a real link, so pagination works without JavaScript. */
  getHref?: (page: number) => string;
  /** `numbered` lists pages with ellipses; `compact` shows "Page 2 of 10" when space is short. */
  variant?: "numbered" | "compact";
  /** How many pages to show on each side of the current one. */
  siblingCount?: number;
  /** The rows on each page, for the page size picker. */
  pageSize?: number;
  /** Shows a page size picker with these choices. */
  pageSizeOptions?: number[];
  /** Called with the page size the person picks. */
  onPageSizeChange?: (pageSize: number) => void;
  /** Names the navigation landmark. Defaults to "Pagination". */
  "aria-label"?: string;
}

/**
 * The pages to list: the first and last, the current one with its neighbours, and an ellipsis for
 * each gap of two or more pages. Page 2 of 10 gives 1 2 3 … 10.
 */
export function pageItems(page: number, pageCount: number, siblings = 1): (number | "ellipsis")[] {
  if (pageCount <= 0) return [];
  const current = Math.min(Math.max(1, page), pageCount);
  const start = Math.max(2, current - siblings);
  const end = Math.min(pageCount - 1, current + siblings);
  const items: (number | "ellipsis")[] = [1];
  if (start > 3) items.push("ellipsis");
  else if (start === 3) items.push(2);
  for (let n = start; n <= end; n++) items.push(n);
  if (end < pageCount - 2) items.push("ellipsis");
  else if (end === pageCount - 2) items.push(pageCount - 1);
  if (pageCount > 1) items.push(pageCount);
  return items;
}
