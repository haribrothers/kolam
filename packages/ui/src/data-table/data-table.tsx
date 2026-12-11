"use client";

import {
  type Column,
  type ColumnDef,
  flexRender,
  type Row as TableRowModel,
  type VisibilityState,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "../../lib/icon/icon";
import { Badge } from "../badge";
import { Button } from "../button";
import { Checkbox } from "../checkbox";
import { DropdownMenu, DropdownMenuCheckboxItem } from "../dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "../popover";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../table";
import {
  type DataTableColumnMeta,
  type DataTableFacetProps,
  type DataTableProps,
  type DataTableViewOptionsProps,
  dataTableStyles,
} from "./styles";

const styles = dataTableStyles();

/** A column's extra settings: its title and whether it holds numbers. */
export function columnMeta<Row>(column: Column<Row, unknown>): DataTableColumnMeta {
  return (column.columnDef.meta ?? {}) as DataTableColumnMeta;
}

/** A column's title: its `meta.title`, else its id. */
export function columnTitle<Row>(column: Column<Row, unknown>): string {
  return columnMeta(column).title ?? column.id;
}

const ariaSort = { asc: "ascending", desc: "descending" } as const;

/**
 * Rows of records on TanStack Table, drawn with the Table component: headings that sort with a
 * click, Enter or Space and report their order with aria-sort, the header row and the first
 * column pinned while the table scrolls, a select column, skeleton rows while loading, and the
 * error and empty states in the body. `virtualize` renders only the rows in view.
 */
export function DataTable<Row>({
  table,
  caption,
  status = "idle",
  skeletonRows = 8,
  error,
  empty,
  virtualize = false,
  rowHeight = 52,
  className,
}: DataTableProps<Row>) {
  const root = useRef<HTMLDivElement>(null);
  const rows = table.getRowModel().rows;
  const columns = table.getVisibleLeafColumns();
  const selectable = columns[0]?.id === "select";
  const virtualizer = useVirtualizer({
    count: virtualize ? rows.length : 0,
    getScrollElement: () =>
      root.current?.querySelector<HTMLElement>("[data-slot=table-container]") ?? null,
    estimateSize: () => rowHeight,
    overscan: 6,
  });
  const items = virtualize ? virtualizer.getVirtualItems() : [];
  const shown: TableRowModel<Row>[] = virtualize
    ? items.flatMap((item) => (rows[item.index] ? [rows[item.index] as TableRowModel<Row>] : []))
    : rows;
  const before = virtualize ? (items[0]?.start ?? 0) : 0;
  const after = virtualize ? virtualizer.getTotalSize() - (items.at(-1)?.end ?? 0) : 0;

  const message = (content: ReactNode) => (
    <TableRow className={styles.message()}>
      <TableCell colSpan={columns.length} className={styles.messageCell()}>
        {content}
      </TableCell>
    </TableRow>
  );
  const spacer = (height: number, key: string) =>
    height > 0 ? (
      <TableRow key={key} aria-hidden="true" className={styles.virtualSpacer()}>
        <TableCell colSpan={columns.length} style={{ height }} />
      </TableRow>
    ) : null;

  let body: ReactNode;
  if (status === "error") body = message(error);
  else if (status !== "loading" && rows.length === 0) body = message(empty);
  else {
    body = (
      <>
        {spacer(before, "before")}
        {shown.map((row) => (
          <TableRow
            key={row.id}
            data-index={virtualize ? row.index : undefined}
            selected={row.getIsSelected()}
            className={styles.row()}
          >
            {row.getVisibleCells().map((cell) => (
              <TableCell key={cell.id} numeric={columnMeta(cell.column).numeric}>
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </TableCell>
            ))}
          </TableRow>
        ))}
        {spacer(after, "after")}
      </>
    );
  }

  return (
    <div
      ref={root}
      data-slot="data-table"
      data-selectable={selectable || undefined}
      className={styles.root()}
    >
      <Table stickyHeader loading={status === "loading"} className={className}>
        <TableCaption className="sr-only">{caption}</TableCaption>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((header) => {
                const column = header.column;
                const sorted = column.getIsSorted();
                return (
                  <TableHead
                    key={header.id}
                    numeric={columnMeta(column).numeric}
                    sort={column.getCanSort() ? (sorted ? ariaSort[sorted] : "none") : undefined}
                    onSort={column.getCanSort() ? () => column.toggleSorting() : undefined}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(column.columnDef.header, header.getContext())}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody skeletonRows={skeletonRows} columns={columns.length}>
          {body}
        </TableBody>
      </Table>
    </div>
  );
}

/**
 * The select column: a header checkbox, "Select all rows", that selects or clears the rows on the
 * current page and shows a dash when only some are picked, and a checkbox per row named after it.
 */
export function selectColumn<Row>(nameOf: (row: Row) => string): ColumnDef<Row> {
  return {
    id: "select",
    enableSorting: false,
    enableHiding: false,
    header: ({ table }) => (
      <Checkbox
        aria-label="Select all rows"
        checked={
          table.getIsAllPageRowsSelected()
            ? true
            : table.getIsSomePageRowsSelected()
              ? "indeterminate"
              : false
        }
        onCheckedChange={(checked) => table.toggleAllPageRowsSelected(checked)}
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        aria-label={`Select ${nameOf(row.original)}`}
        checked={row.getIsSelected()}
        onCheckedChange={(checked) => row.toggleSelected(checked)}
      />
    ),
  };
}

/** Reads the hidden column ids saved under `storageKey`; nothing when storage is unavailable. */
function readHidden(storageKey: string): VisibilityState {
  try {
    const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? "[]");
    return Array.isArray(saved)
      ? Object.fromEntries(saved.filter((id) => typeof id === "string").map((id) => [id, false]))
      : {};
  } catch {
    return {};
  }
}

/**
 * Which columns show, kept in `localStorage` under `storageKey` as the list of hidden column ids.
 * When storage is unavailable (private browsing) the choice still holds for the session.
 */
export function useColumnVisibility(storageKey: string) {
  const [visibility, setVisibility] = useState<VisibilityState>({});
  useEffect(() => setVisibility(readHidden(storageKey)), [storageKey]);
  const update = useCallback(
    (next: VisibilityState | ((current: VisibilityState) => VisibilityState)) => {
      setVisibility((current) => {
        const value = typeof next === "function" ? next(current) : next;
        const hidden = Object.entries(value)
          .filter(([, visible]) => !visible)
          .map(([id]) => id);
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(hidden));
        } catch {
          // Private browsing: the choice lasts for the session only.
        }
        return value;
      });
    },
    [storageKey],
  );
  return [visibility, update] as const;
}

/**
 * A facet filter chip: "+ Status" with a dashed border while nothing is picked, then "Status" and
 * the picked values. It opens a list of the column's values, each with its row count.
 */
export function DataTableFacet({
  title,
  options,
  selected,
  onSelectedChange,
  disabled,
}: DataTableFacetProps) {
  const toggle = (value: string, checked: boolean) => {
    const next = new Set(selected);
    if (checked) next.add(value);
    else next.delete(value);
    onSelectedChange(options.filter((o) => next.has(o.value)).map((o) => o.value));
  };
  const picked = options.filter((option) => selected.includes(option.value));
  return (
    <Popover align="start">
      <PopoverTrigger
        size="sm"
        disabled={disabled}
        data-empty={picked.length === 0 ? "true" : "false"}
        className={styles.facet()}
      >
        {picked.length === 0 ? <Icon name="plus" /> : null}
        {title}
        {picked.length > 0 ? (
          <span className={styles.facetValues()}>
            {picked.map((option) => (
              <Badge key={option.value} variant="secondary" size="sm">
                {option.label}
              </Badge>
            ))}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent aria-label={title}>
        <div className={styles.facetList()}>
          {options.map((option) => (
            <div key={option.value} className={styles.facetRow()}>
              <Checkbox
                label={option.label}
                checked={selected.includes(option.value)}
                onCheckedChange={(checked) => toggle(option.value, checked)}
              />
              <span className={styles.facetCount()}>{option.count}</span>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** The "View" menu: a checkbox item per column that can be hidden, ticked while it shows. */
export function DataTableViewOptions<Row>({ table, disabled }: DataTableViewOptionsProps<Row>) {
  return (
    <DropdownMenu
      align="end"
      trigger={
        <Button variant="outline" size="sm" disabled={disabled}>
          View
        </Button>
      }
    >
      {table
        .getAllLeafColumns()
        .filter((column) => column.getCanHide())
        .map((column) => (
          <DropdownMenuCheckboxItem
            key={column.id}
            checked={column.getIsVisible()}
            onCheckedChange={(checked) => column.toggleVisibility(checked)}
          >
            {columnTitle(column)}
          </DropdownMenuCheckboxItem>
        ))}
    </DropdownMenu>
  );
}
