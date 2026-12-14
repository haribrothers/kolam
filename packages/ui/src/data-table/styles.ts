import type { Row as TanstackRow, Table as TanstackTable } from "@tanstack/react-table";
import type { ReactNode } from "react";
import { tv } from "tailwind-variants";
import { focusRing, touchHitArea } from "../../system/control";

export const dataTableStyles = tv({
  slots: {
    // The select column is 48 px wide; the column after it stays pinned beside it while the
    // table scrolls sideways. A pinned column's edge line shows only while columns scroll under it.
    root: [
      "relative flex min-w-0 flex-col",
      "[&_thead_th]:bg-background-sunken",
      "data-selectable:[&_tr>:first-child]:w-12 data-selectable:[&_tr>:first-child]:min-w-12",
      "data-selectable:[&_tr>:nth-child(2)]:sticky data-selectable:[&_tr>:nth-child(2)]:start-12",
      "data-selectable:[&_tr>:nth-child(2)]:z-1 data-selectable:[&_tr>:nth-child(2)]:bg-inherit",
      "data-selectable:[&_thead_tr>:nth-child(2)]:z-3",
      "data-scrolled-start:[&_[data-pin-edge=start]>[data-slot=pin-edge]]:opacity-100",
      "data-scrolled-end:[&_[data-pin-edge=end]>[data-slot=pin-edge]]:opacity-100",
    ],
    row: "h-13 data-selected:bg-accent-subtle data-selected:hover:bg-accent-subtle",
    pinned: "bg-inherit",
    pinEdge: [
      "pointer-events-none absolute inset-y-0 w-px bg-border opacity-0",
      "transition-opacity duration-(--duration-fast) ease-standard motion-reduce:transition-none",
    ],
    headMenu: "size-6 text-muted-foreground",
    pinIcon: "size-3 shrink-0 text-muted-foreground",
    expand: "size-7 text-muted-foreground [&_svg]:transition-transform",
    expandSpacer: "inline-block size-7 shrink-0",
    detailRow: "h-auto! bg-background-sunken hover:bg-background-sunken!",
    detailCell: "p-0!",
    // The panel grows to its height when it opens; with reduced motion it appears at once.
    detailPanel: [
      "grid grid-rows-[1fr] starting:grid-rows-[0fr]",
      "transition-[grid-template-rows] duration-(--duration-fast) ease-standard motion-reduce:transition-none",
    ],
    detailInner: "min-h-0 overflow-hidden",
    groupRow: "bg-background-sunken hover:bg-background-sunken font-medium",
    groupToggle: [
      touchHitArea,
      focusRing,
      "relative -ms-1 inline-flex cursor-pointer items-center gap-1.5 rounded-badge px-1 font-medium text-foreground",
      "[&_svg]:size-4 [&_svg]:text-muted-foreground",
    ],
    groupLabel: "flex items-center gap-3",
    groupCount: "font-normal text-muted-foreground",
    aggregateLabel: "me-1.5 font-normal text-muted-foreground text-xs",
    editable: ["cursor-text", focusRing],
    editing: "py-1",
    editedMark: "me-1.5 inline-block size-1.5 shrink-0 rounded-full bg-accent align-middle",
    editorError: "mt-1 text-danger-text text-xs",
    saveBar: [
      "flex flex-wrap items-center gap-3 border-border border-t bg-background-sunken px-3 py-2 text-sm",
    ],
    saveCount: "flex items-center gap-2 font-medium",
    saveActions: "ms-auto flex items-center gap-2",
    toolbarGroup: "inline-flex items-center gap-1",
    groupBy: "flex items-center gap-2 text-muted-foreground text-sm",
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

/** A choice in a select cell editor. */
export interface DataTableEditorOption {
  value: string;
  label: string;
}

/** What a column of a data table needs beyond TanStack's definition. */
export interface DataTableColumnMeta {
  /** The column's title, shown in the View menu, the column menu and the CSV header. */
  title?: string;
  /** Right-aligns the column with tabular figures. */
  numeric?: boolean;
  /** Pins the column to the left or right edge when the table first renders. */
  pin?: "left" | "right";
  /**
   * Makes the column's cells editable in place, with a text field, a number field or a select.
   * Editing is on when the table has `onCellsSave`.
   */
  editor?: "text" | "number" | "select";
  /** The choices of a `select` editor. */
  options?: DataTableEditorOption[];
  /**
   * The word before a group's total in this column, such as "sum". Defaults to the name of the
   * column's `aggregationFn` (`mean` reads "avg").
   */
  aggregationLabel?: string;
}

/** One edited cell, as `onCellsSave` receives it. */
export interface DataTableCellChange<Row> {
  /** The row's id, from `getRowId`. */
  rowId: string;
  /** The row as it was before the edit. */
  row: Row;
  columnId: string;
  /** The new value: a string, or a number from a number editor. */
  value: unknown;
  /** The value before the edit. */
  previous: unknown;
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
  /**
   * A panel shown under an expanded row, across the full width. Pair it with TanStack's
   * `getRowCanExpand` and an `expandColumn` to open it.
   */
  renderDetail?: (row: TanstackRow<Row>) => ReactNode;
  /**
   * Gives each column heading a menu: sort, Pin to left, Pin to right or Unpin, and Hide column,
   * as far as the column allows them.
   */
  columnMenu?: boolean;
  /** The count beside a group's value on its header row, such as "12 customers". */
  groupCountLabel?: (count: number) => string;
  /** The row's name, for the cell editors' labels, such as the customer's name. */
  rowLabel?: (row: Row) => string;
  /**
   * Turns on editing for the columns with `meta.editor`. Edited cells wait in a save bar; Save
   * changes calls this with every change, and Discard puts the old values back.
   */
  onCellsSave?: (changes: DataTableCellChange<Row>[]) => void;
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

export interface DataTableExpandAllProps<Row> {
  table: TanstackTable<Row>;
  disabled?: boolean;
}

export interface DataTableGroupByProps<Row> {
  table: TanstackTable<Row>;
  /** The ids of the columns rows can be grouped by, in the order the select lists them. */
  columns: string[];
  disabled?: boolean;
}

export interface DataTableRowExpandProps<Row> {
  row: TanstackRow<Row>;
  /** The button's accessible name, such as "Show details for Meera Iyer". */
  label: string;
}
