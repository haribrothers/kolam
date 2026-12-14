import type { ComponentProps, MouseEvent, ReactNode } from "react";
import { tv } from "tailwind-variants";
import { focusRing, touchHitArea } from "../../system/control";

export const tableStyles = tv({
  slots: {
    // Wide tables scroll inside this box; the first column stays put while they do.
    container: ["relative w-full overflow-auto bg-surface", focusRing],
    table: [
      "w-full caption-top border-separate border-spacing-0 text-foreground text-sm",
      "[&_tr>:first-child]:sticky [&_tr>:first-child]:start-0 [&_tr>:first-child]:z-1",
      "[&_tr>:first-child]:bg-inherit",
    ],
    caption: "pb-2 text-start font-medium text-foreground text-sm",
    header: "",
    body: "",
    footer: "font-medium",
    row: [
      "h-table-row bg-surface transition-colors duration-(--duration-fast) ease-standard",
      "pointer-coarse:h-touch-min",
      "data-selected:bg-nav-active",
    ],
    head: "h-table-row whitespace-nowrap px-3 text-start align-middle font-medium text-muted-foreground text-xs pointer-coarse:h-touch-min",
    headInner: "inline-flex items-center gap-1 align-middle",
    cell: "px-3 py-0 align-middle",
    sort: [
      "relative -mx-1 inline-flex cursor-pointer items-center gap-1 rounded-badge px-1 font-medium",
      touchHitArea,
      "hover:text-foreground data-sorted:text-foreground [&_svg]:size-3.5 [&_svg]:shrink-0",
      focusRing,
    ],
  },
  variants: {
    stickyHeader: {
      true: {
        table: "[&_thead_tr>:first-child]:z-3",
        head: "sticky top-0 z-2 bg-surface",
      },
    },
    bordered: {
      true: {
        container: "rounded-card border border-border",
        head: "border-border border-b not-last:border-e",
        cell: "border-border border-b not-last:border-e",
      },
      false: {
        head: "border-border border-b",
        cell: "border-border border-b",
      },
    },
    interactive: {
      true: { row: "hover:bg-hover data-selected:hover:bg-nav-active" },
    },
    striped: {
      true: { row: "even:bg-muted" },
    },
    numeric: {
      true: { head: "text-end", cell: "text-end tabular-nums" },
    },
  },
  defaultVariants: { bordered: false },
});

export interface TableProps extends Omit<ComponentProps<"table">, "className"> {
  /** compact rows are 32 px tall; default rows follow the page density (40 px by default). */
  density?: "default" | "compact";
  /** Shades every other body row. */
  striped?: boolean;
  /** Keeps the header row in view while the table scrolls inside a box with a max height. */
  stickyHeader?: boolean;
  /** Draws lines between every cell and a border around the table. */
  bordered?: boolean;
  /** While rows are fetching: skeleton rows in the body and aria-busy on the table. */
  loading?: boolean;
  /** Classes for the scrolling box around the table, such as a max height. */
  className?: string;
  children?: ReactNode;
}

export interface TableRowProps extends ComponentProps<"tr"> {
  /** Shows the row as chosen, such as when its checkbox is ticked. */
  selected?: boolean;
}

export interface TableHeadProps extends ComponentProps<"th"> {
  /** Aligns the heading with a column of numbers. */
  numeric?: boolean;
  /** The column's sort order. With `onSort`, the heading is a button and sets aria-sort. */
  sort?: "ascending" | "descending" | "none";
  /**
   * Runs when the person asks to sort by this column, with the click (Enter and Space click the
   * button too), so Shift can add the column to a sort. The table never reorders rows itself.
   */
  onSort?: (event: MouseEvent) => void;
  /** Content after the heading and outside its sort button, such as a column menu button. */
  end?: ReactNode;
}

export interface TableCellProps extends ComponentProps<"td"> {
  /** Right-aligns the value with tabular figures, so amounts line up. */
  numeric?: boolean;
}

export interface TableBodyProps extends ComponentProps<"tbody"> {
  /** How many skeleton rows show while the table is loading. */
  skeletonRows?: number;
  /** Columns per skeleton row; counted from the TableHeader when left out. */
  columns?: number;
}
