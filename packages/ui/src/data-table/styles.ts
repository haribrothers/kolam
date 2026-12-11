import type { Table as TanstackTable } from "@tanstack/react-table";
import type { ReactNode } from "react";
import { tv } from "tailwind-variants";

export const dataTableStyles = tv({
  slots: {
    // The select column is 48 px wide; the column after it stays pinned beside it while the
    // table scrolls sideways.
    root: [
      "relative flex min-w-0 flex-col",
      "[&_thead_th]:bg-background-sunken",
      "data-selectable:[&_tr>:first-child]:w-12 data-selectable:[&_tr>:first-child]:min-w-12",
      "data-selectable:[&_tr>:nth-child(2)]:sticky data-selectable:[&_tr>:nth-child(2)]:start-12",
      "data-selectable:[&_tr>:nth-child(2)]:z-1 data-selectable:[&_tr>:nth-child(2)]:bg-inherit",
      "data-selectable:[&_thead_tr>:nth-child(2)]:z-3",
    ],
    row: "h-13 data-selected:bg-accent-subtle data-selected:hover:bg-accent-subtle",
    message: "h-auto! hover:bg-surface!",
    messageCell: "px-3 py-10",
    virtualSpacer: "h-auto! p-0! hover:bg-surface! [&>td]:border-0 [&>td]:p-0",
    facet: [
      "gap-1.5 data-[empty=true]:border-dashed data-[empty=true]:border-input data-[empty=true]:text-muted-foreground",
    ],
    facetValues: "flex items-center gap-1 border-border border-s ps-1.5",
    facetList: "flex min-w-52 flex-col gap-1 p-1",
    facetRow: "flex min-h-8 items-center justify-between gap-6",
    facetCount: "font-mono text-muted-foreground text-xs tabular-nums",
  },
});

/** What a column of a data table needs beyond TanStack's definition. */
export interface DataTableColumnMeta {
  /** The column's title, shown in the View menu and the CSV header. */
  title?: string;
  /** Right-aligns the column with tabular figures. */
  numeric?: boolean;
}

export interface DataTableProps<Row> {
  /** The TanStack table instance, from `useReactTable`. */
  table: TanstackTable<Row>;
  /** The table's name for screen readers, such as "Customers". */
  caption: string;
  /** `loading` shows skeleton rows under the real header; `error` shows `error` in the body. */
  status?: "idle" | "loading" | "error";
  /** How many skeleton rows to show while loading: the page size. */
  skeletonRows?: number;
  /** What the body shows when `status` is `error`, such as a message and a Try again button. */
  error?: ReactNode;
  /** What the body shows when there are no rows, such as an empty state. */
  empty?: ReactNode;
  /**
   * Renders only the rows in view, for long lists on one page. The table scrolls inside a box,
   * so give it a height with `className`.
   */
  virtualize?: boolean;
  /** The row height in pixels the virtual list measures with. */
  rowHeight?: number;
  /** Classes for the scrolling box, such as a max height. */
  className?: string;
}

export interface DataTableFacetOption {
  value: string;
  label: string;
  /** How many rows have this value; values with 0 still list and can be picked. */
  count: number;
}

export interface DataTableFacetProps {
  /** The column's title, such as "Status". */
  title: string;
  options: DataTableFacetOption[];
  /** The values picked, in the options' order. */
  selected: string[];
  onSelectedChange: (selected: string[]) => void;
  disabled?: boolean;
}

export interface DataTableViewOptionsProps<Row> {
  table: TanstackTable<Row>;
  disabled?: boolean;
}
