"use client";

import {
  type Cell,
  type Column,
  type ColumnDef,
  flexRender,
  type Header,
  type Row as TableRowModel,
  type VisibilityState,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  type CSSProperties,
  Fragment,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Badge } from "../badge";
import { Button } from "../button";
import { Checkbox } from "../checkbox";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "../dropdown-menu";
import { Icon } from "../icon";
import { Input } from "../input";
import { Popover, PopoverContent, PopoverTrigger } from "../popover";
import { Select, SelectItem } from "../select";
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
  type DataTableCellChange,
  type DataTableColumnMeta,
  type DataTableExpandAllProps,
  type DataTableFacetProps,
  type DataTableGroupByProps,
  type DataTableProps,
  type DataTableRowExpandProps,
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

/** The columns that hold controls rather than data; sub-rows indent the first column after them. */
const utilityColumns = new Set(["select", "expand"]);

/** The word before a group's total, from the column's aggregation. */
const aggregationWords: Record<string, string> = {
  sum: "sum",
  mean: "avg",
  median: "median",
  min: "min",
  max: "max",
  count: "count",
};

/** Runs on the client before paint, and quietly on the server. */
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Where each pinned column sits: its side and its distance from that edge, in px. */
type PinPlaces = Record<string, { side: "left" | "right"; offset: number; edge: boolean }>;

/**
 * Measures the pinned columns' header cells and returns where each one sticks. Pinned columns
 * that together take more than half the table's width stop pinning and scroll with the rest.
 */
function usePinPlaces<Row>(
  table: DataTableProps<Row>["table"],
  root: RefObject<HTMLDivElement | null>,
): { places: PinPlaces; scrolled: { start: boolean; end: boolean } } {
  const [places, setPlaces] = useState<PinPlaces>({});
  const [scrolled, setScrolled] = useState({ start: false, end: false });
  const left = table.getLeftVisibleLeafColumns().map((column) => column.id);
  const right = table.getRightVisibleLeafColumns().map((column) => column.id);
  const key = `${left.join(",")}|${right.join(",")}`;

  const measure = useCallback(() => {
    const element = root.current;
    const box = element?.querySelector<HTMLElement>("[data-slot=table-container]");
    if (!element || !box) return;
    const width = (id: string) =>
      element.querySelector<HTMLElement>(`thead th[data-column-id="${id}"]`)?.offsetWidth ?? 0;
    const next: PinPlaces = {};
    let total = 0;
    let offset = 0;
    left.forEach((id, index) => {
      next[id] = { side: "left", offset, edge: index === left.length - 1 };
      offset += width(id);
    });
    total += offset;
    offset = 0;
    [...right].reverse().forEach((id, index) => {
      next[id] = { side: "right", offset, edge: index === right.length - 1 };
      offset += width(id);
    });
    total += offset;
    const fits = total <= box.clientWidth / 2;
    const value = fits ? next : {};
    setPlaces((current) => (JSON.stringify(current) === JSON.stringify(value) ? current : value));
    const position = Math.abs(box.scrollLeft);
    const max = box.scrollWidth - box.clientWidth;
    const now = { start: position > 0, end: max > 0 && position < max - 1 };
    setScrolled((current) =>
      current.start === now.start && current.end === now.end ? current : now,
    );
  }, [key, root]);

  useBeforePaint(() => {
    if (key === "|") {
      setPlaces((current) => (Object.keys(current).length === 0 ? current : {}));
      return;
    }
    measure();
    const box = root.current?.querySelector<HTMLElement>("[data-slot=table-container]");
    if (!box) return;
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    box.addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      box.removeEventListener("scroll", measure);
    };
  }, [key, measure, root]);

  return { places, scrolled: key === "|" ? { start: false, end: false } : scrolled };
}

/** Pins the columns whose `meta.pin` asks for it, once, when the table first renders. */
function usePinsFromMeta<Row>(table: DataTableProps<Row>["table"]) {
  const done = useRef(false);
  useBeforePaint(() => {
    if (done.current) return;
    done.current = true;
    const state = table.getState().columnPinning;
    const pinned = new Set([...(state.left ?? []), ...(state.right ?? [])]);
    const left = [...(state.left ?? [])];
    const right = [...(state.right ?? [])];
    for (const column of table.getAllLeafColumns()) {
      const pin = columnMeta(column).pin;
      if (!pin || pinned.has(column.id)) continue;
      (pin === "left" ? left : right).push(column.id);
    }
    if (left.length !== (state.left?.length ?? 0) || right.length !== (state.right?.length ?? 0)) {
      table.setColumnPinning({ left, right });
    }
  }, [table]);
}

/**
 * A cell's key, also its `data-cell-key`. JSON keeps any row or column id apart and survives
 * server rendering, which would turn a control character into U+FFFD.
 */
const cellKey = (rowId: string, columnId: string) => JSON.stringify([rowId, columnId]);

/** Reads a typed number: digits with an optional sign and decimals; commas and spaces are ignored. */
function parseNumber(text: string): number | undefined {
  const plain = text.replace(/[,\s]/g, "");
  return /^-?\d+(\.\d+)?$/.test(plain) ? Number(plain) : undefined;
}

interface CellEditorProps {
  kind: "text" | "number" | "select";
  value: unknown;
  label: string;
  options: { value: string; label: string }[];
  onCommit: (value: unknown) => void;
  onCancel: () => void;
  /** Keeps the value and moves to the next (1) or previous (-1) editable cell. */
  onMove: (value: unknown, step: 1 | -1) => void;
}

/**
 * A cell's editor. Enter keeps the value, Esc puts the old one back and Tab keeps it and moves
 * on. A number editor that doesn't hold a number stays open with "Enter a number".
 */
function CellEditor({ kind, value, label, options, onCommit, onCancel, onMove }: CellEditorProps) {
  const [text, setText] = useState(value === null || value === undefined ? "" : String(value));
  const [invalid, setInvalid] = useState(false);
  const done = useRef(false);
  const errorId = useId();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    input.current?.focus();
    input.current?.select();
  }, []);

  const finish = (action: () => void) => {
    if (done.current) return;
    done.current = true;
    action();
  };

  if (kind === "select") {
    return (
      <Select
        size="sm"
        defaultOpen
        aria-label={label}
        value={String(value ?? "")}
        onValueChange={(next) => finish(() => onCommit(next))}
        onOpenChange={(open) => {
          if (!open) setTimeout(() => finish(onCancel), 0);
        }}
      >
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </Select>
    );
  }

  /** The typed value, or undefined when a number editor doesn't hold a number. */
  const read = (): { ok: true; value: unknown } | { ok: false } => {
    if (kind === "text") return { ok: true, value: text };
    const number = parseNumber(text);
    return number === undefined ? { ok: false } : { ok: true, value: number };
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      finish(onCancel);
    } else if (event.key === "Enter" || event.key === "Tab") {
      event.preventDefault();
      event.stopPropagation();
      const result = read();
      if (!result.ok) {
        setInvalid(true);
        return;
      }
      const step = event.shiftKey ? -1 : 1;
      if (event.key === "Enter") finish(() => onCommit(result.value));
      else finish(() => onMove(result.value, step));
    }
  };

  return (
    <div>
      <Input
        ref={input}
        size="sm"
        aria-label={label}
        inputMode={kind === "number" ? "decimal" : undefined}
        value={text}
        invalid={invalid}
        aria-describedby={invalid ? errorId : undefined}
        onChange={(event) => {
          setText(event.target.value);
          if (invalid) setInvalid(false);
        }}
        onKeyDown={onKeyDown}
        onBlur={() => {
          const result = read();
          finish(() => (result.ok ? onCommit(result.value) : onCancel()));
        }}
        className={kind === "number" ? "text-end tabular-nums" : undefined}
      />
      {invalid ? (
        <p id={errorId} className={styles.editorError()}>
          Enter a number
        </p>
      ) : null}
    </div>
  );
}

/** The heading's menu: sort, Pin to left, Pin to right or Unpin, and Hide column. */
function ColumnMenu<Row>({ column }: { column: Column<Row, unknown> }) {
  const title = columnTitle(column);
  const pinned = column.getIsPinned();
  const choose = (action: () => void) => ({ onClick: action, onSelect: action });
  const canSort = column.getCanSort();
  const canPin = column.getCanPin();
  const canHide = column.getCanHide();
  if (!canSort && !canPin && !canHide) return null;
  return (
    <DropdownMenu
      align="start"
      trigger={
        <Button
          variant="ghost"
          size="icon"
          aria-label={`${title} column menu`}
          className={styles.headMenu()}
        >
          <Icon name="chevron-down" />
        </Button>
      }
    >
      {canSort ? (
        <>
          <DropdownMenuItem
            icon={<Icon name="arrow-up" />}
            {...choose(() => column.toggleSorting(false))}
          >
            Sort ascending
          </DropdownMenuItem>
          <DropdownMenuItem
            icon={<Icon name="arrow-down" />}
            {...choose(() => column.toggleSorting(true))}
          >
            Sort descending
          </DropdownMenuItem>
          {canPin || canHide ? <DropdownMenuSeparator /> : null}
        </>
      ) : null}
      {canPin ? (
        <>
          {pinned === "left" ? (
            <DropdownMenuItem icon={<Icon name="pin" />} {...choose(() => column.pin(false))}>
              Unpin
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem icon={<Icon name="pin" />} {...choose(() => column.pin("left"))}>
              Pin to left
            </DropdownMenuItem>
          )}
          {pinned === "right" ? (
            <DropdownMenuItem icon={<Icon name="pin" />} {...choose(() => column.pin(false))}>
              Unpin
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem icon={<Icon name="pin" />} {...choose(() => column.pin("right"))}>
              Pin to right
            </DropdownMenuItem>
          )}
          {canHide ? <DropdownMenuSeparator /> : null}
        </>
      ) : null}
      {canHide ? (
        <DropdownMenuItem
          icon={<Icon name="eye-off" />}
          {...choose(() => column.toggleVisibility(false))}
        >
          Hide column
        </DropdownMenuItem>
      ) : null}
    </DropdownMenu>
  );
}

/**
 * Rows of records on TanStack Table, drawn with the Table component: headings that sort with a
 * click, Enter or Space and report their order with aria-sort, the header row and the first
 * column pinned while the table scrolls (or the columns `columnPinning` names, on either side), a
 * select column, rows that open a detail panel or their sub-rows, group header rows with totals,
 * cells edited in place with a save bar, skeleton rows while loading, and the error and empty
 * states in the body. `virtualize` renders only the rows in view.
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
  renderDetail,
  columnMenu = false,
  groupCountLabel = String,
  rowLabel,
  onCellsSave,
}: DataTableProps<Row>) {
  const root = useRef<HTMLDivElement>(null);
  const rows = table.getRowModel().rows;
  const columns = table.getVisibleLeafColumns();
  const selectable = columns[0]?.id === "select";
  const pinning = table.getState().columnPinning;
  const pinningOn = (pinning.left?.length ?? 0) + (pinning.right?.length ?? 0) > 0;
  usePinsFromMeta(table);
  const { places, scrolled } = usePinPlaces(table, root);

  const [drafts, setDrafts] = useState<Record<string, DataTableCellChange<Row>>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const refocus = useRef<string | null>(null);
  const editable = (cell: Cell<Row, unknown>) =>
    Boolean(onCellsSave && columnMeta(cell.column).editor && !cell.row.getIsGrouped());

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

  // After an editor closes, focus goes back to its cell.
  useEffect(() => {
    if (editing !== null || refocus.current === null) return;
    const key = refocus.current;
    refocus.current = null;
    const cells = root.current?.querySelectorAll<HTMLElement>("[data-cell-key]") ?? [];
    for (const cell of cells) {
      if (cell.dataset.cellKey === key) cell.focus();
    }
  }, [editing]);

  /** Where a pinned cell sticks; other cells stop the default first-column pin while any is set. */
  const pinStyle = (columnId: string, header: boolean): CSSProperties | undefined => {
    if (!pinningOn) return undefined;
    const place = places[columnId];
    if (!place) return { insetInlineStart: "auto" };
    return {
      position: "sticky",
      ...(place.side === "left"
        ? { insetInlineStart: place.offset, insetInlineEnd: "auto" }
        : { insetInlineEnd: place.offset, insetInlineStart: "auto" }),
      zIndex: header ? 3 : 1,
    };
  };
  const pinEdge = (columnId: string) => {
    const place = places[columnId];
    if (!place?.edge) return undefined;
    return place.side === "left" ? "start" : "end";
  };
  const edgeLine = (columnId: string) => {
    const edge = pinEdge(columnId);
    if (!edge) return null;
    return (
      <span
        aria-hidden="true"
        data-slot="pin-edge"
        className={styles.pinEdge({ className: edge === "start" ? "end-0" : "start-0" })}
      />
    );
  };

  const editableKeys = () =>
    shown.flatMap((row) =>
      row.getIsGrouped()
        ? []
        : row
            .getVisibleCells()
            .filter(editable)
            .map((cell) => cellKey(row.id, cell.column.id)),
    );

  const keep = (cell: Cell<Row, unknown>, value: unknown) => {
    const key = cellKey(cell.row.id, cell.column.id);
    const previous = cell.row.getValue(cell.column.id);
    setDrafts((current) => {
      const next = { ...current };
      if (Object.is(value, previous)) delete next[key];
      else
        next[key] = {
          rowId: cell.row.id,
          row: cell.row.original,
          columnId: cell.column.id,
          value,
          previous,
        };
      return next;
    });
  };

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

  const renderCell = (cell: Cell<Row, unknown>, indent: number) => {
    const meta = columnMeta(cell.column);
    const key = cellKey(cell.row.id, cell.column.id);
    const style: CSSProperties = {
      ...pinStyle(cell.column.id, false),
      ...(indent > 0 ? { paddingInlineStart: `calc(0.75rem + ${indent * 1.5}rem)` } : {}),
    };
    const pinned = Boolean(places[cell.column.id]);
    const common = {
      key: cell.id,
      numeric: meta.numeric,
      style,
      "data-pin-edge": pinEdge(cell.column.id),
      className: pinned ? styles.pinned() : undefined,
    } as const;
    if (cell.getIsPlaceholder()) return <TableCell {...common} />;
    if (!editable(cell)) {
      return (
        <TableCell {...common}>
          {flexRender(cell.column.columnDef.cell, cell.getContext())}
          {edgeLine(cell.column.id)}
        </TableCell>
      );
    }
    const draft = drafts[key];
    const context = cell.getContext();
    const shownContext = draft
      ? ({
          ...context,
          getValue: () => draft.value,
          renderValue: () => draft.value,
        } as typeof context)
      : context;
    const title = columnTitle(cell.column);
    const name = rowLabel ? rowLabel(cell.row.original) : cell.row.id;
    if (editing === key) {
      const close = () => {
        refocus.current = key;
        setEditing(null);
      };
      return (
        <TableCell {...common} data-cell-key={key} className={styles.editing()}>
          <CellEditor
            kind={meta.editor ?? "text"}
            value={draft ? draft.value : cell.getValue()}
            label={`${title}, ${name}`}
            options={meta.options ?? []}
            onCommit={(value) => {
              keep(cell, value);
              close();
            }}
            onCancel={close}
            onMove={(value, step) => {
              keep(cell, value);
              const keys = editableKeys();
              const next = keys[keys.indexOf(key) + step];
              if (next) setEditing(next);
              else close();
            }}
          />
          {edgeLine(cell.column.id)}
        </TableCell>
      );
    }
    return (
      <TableCell
        {...common}
        tabIndex={0}
        data-cell-key={key}
        data-edited={draft ? "" : undefined}
        className={styles.editable({ className: common.className })}
        onDoubleClick={() => setEditing(key)}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          if (event.key === "Enter" || event.key === "F2") {
            event.preventDefault();
            setEditing(key);
          }
        }}
      >
        {draft ? (
          <>
            <span aria-hidden="true" className={styles.editedMark()} />
            <span className="sr-only">Edited </span>
          </>
        ) : null}
        {flexRender(cell.column.columnDef.cell, shownContext)}
        {edgeLine(cell.column.id)}
      </TableCell>
    );
  };

  const firstDataColumn = columns.find((column) => !utilityColumns.has(column.id))?.id;

  const groupRow = (row: TableRowModel<Row>) => {
    const cells = row.getVisibleCells();
    const firstTotal = cells.findIndex((cell) => cell.getIsAggregated());
    const lead = Math.max(1, firstTotal === -1 ? cells.length : firstTotal);
    const label = String(row.groupingValue ?? "");
    const count = row.getLeafRows().filter((leaf) => !leaf.getIsGrouped()).length;
    const expanded = row.getIsExpanded();
    return (
      <TableRow key={row.id} data-group="" data-depth={row.depth} className={styles.groupRow()}>
        <TableCell
          colSpan={lead}
          style={{
            ...pinStyle(cells[0]?.column.id ?? "", false),
            ...(row.depth > 0
              ? { paddingInlineStart: `calc(0.75rem + ${row.depth * 1.5}rem)` }
              : {}),
          }}
        >
          <span className={styles.groupLabel()}>
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => row.toggleExpanded()}
              className={styles.groupToggle()}
            >
              <Icon
                name={expanded ? "chevron-down" : "chevron-right"}
                className="rtl:-scale-x-100"
              />
              {label}
            </button>
            <span className={styles.groupCount()}>{groupCountLabel(count)}</span>
          </span>
        </TableCell>
        {cells.slice(lead).map((cell) => {
          const meta = columnMeta(cell.column);
          const fn = cell.column.columnDef.aggregationFn;
          const word =
            meta.aggregationLabel ?? (typeof fn === "string" ? aggregationWords[fn] : "");
          return (
            <TableCell
              key={cell.id}
              numeric={meta.numeric}
              style={pinStyle(cell.column.id, false)}
              data-pin-edge={pinEdge(cell.column.id)}
              className={places[cell.column.id] ? styles.pinned() : undefined}
            >
              {cell.getIsAggregated() ? (
                <>
                  {word ? <span className={styles.aggregateLabel()}>{word}</span> : null}
                  {flexRender(
                    // TanStack gives every column a plain aggregatedCell; a column without its
                    // own shows the total through its cell, so the total is formatted like it.
                    cell.column.columnDef.aggregatedCell !==
                      table._getDefaultColumnDef().aggregatedCell
                      ? cell.column.columnDef.aggregatedCell
                      : cell.column.columnDef.cell,
                    cell.getContext(),
                  )}
                </>
              ) : null}
              {edgeLine(cell.column.id)}
            </TableCell>
          );
        })}
      </TableRow>
    );
  };

  /** Right opens a row and Left closes it while focus is anywhere in the row but an editor. */
  const rowKeys = (row: TableRowModel<Row>) => (event: KeyboardEvent<HTMLTableRowElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest("input, textarea, select, [role=combobox], [role=listbox]")) return;
    const forward = event.key === (isRtl(target) ? "ArrowLeft" : "ArrowRight");
    const back = event.key === (isRtl(target) ? "ArrowRight" : "ArrowLeft");
    if (forward && row.getCanExpand() && !row.getIsExpanded()) {
      event.preventDefault();
      row.toggleExpanded(true);
    } else if (back && row.getIsExpanded()) {
      event.preventDefault();
      row.toggleExpanded(false);
    }
  };

  let body: ReactNode;
  if (status === "error") body = message(error);
  else if (status !== "loading" && rows.length === 0) body = message(empty);
  else {
    body = (
      <>
        {spacer(before, "before")}
        {shown.map((row) => {
          if (row.getIsGrouped()) return groupRow(row);
          const detail =
            renderDetail && row.getIsExpanded() && !virtualize ? (
              <TableRow className={styles.detailRow()}>
                <TableCell colSpan={columns.length} className={styles.detailCell()}>
                  <div data-slot="data-table-detail" className={styles.detailPanel()}>
                    <div className={styles.detailInner()}>{renderDetail(row)}</div>
                  </div>
                </TableCell>
              </TableRow>
            ) : null;
          return (
            <Fragment key={row.id}>
              <TableRow
                data-index={virtualize ? row.index : undefined}
                data-depth={row.depth > 0 ? row.depth : undefined}
                selected={row.getIsSelected()}
                className={styles.row()}
                onKeyDown={row.getCanExpand() ? rowKeys(row) : undefined}
              >
                {row
                  .getVisibleCells()
                  .map((cell) =>
                    renderCell(cell, cell.column.id === firstDataColumn ? row.depth : 0),
                  )}
              </TableRow>
              {detail}
            </Fragment>
          );
        })}
        {spacer(after, "after")}
      </>
    );
  }

  const changes = Object.values(drafts);
  const headCell = (header: Header<Row, unknown>) => {
    const column = header.column;
    const sorted = column.getIsSorted();
    const pinned = Boolean(places[column.id]);
    const menu = columnMenu && !header.isPlaceholder ? <ColumnMenu column={column} /> : null;
    const pinIcon = column.getIsPinned() ? <Icon name="pin" className={styles.pinIcon()} /> : null;
    return (
      <TableHead
        key={header.id}
        data-column-id={column.id}
        numeric={columnMeta(column).numeric}
        sort={column.getCanSort() ? (sorted ? ariaSort[sorted] : "none") : undefined}
        onSort={
          column.getCanSort()
            ? // Shift with a click, Enter or Space adds the column to the sort.
              (event?: MouseEvent) =>
                column.toggleSorting(
                  undefined,
                  column.getCanMultiSort() && Boolean(event?.shiftKey),
                )
            : undefined
        }
        style={pinStyle(column.id, true)}
        data-pin-edge={pinEdge(column.id)}
        className={pinned ? styles.pinned() : undefined}
        end={
          pinIcon || menu || pinEdge(column.id) ? (
            <>
              {pinIcon}
              {menu}
              {edgeLine(column.id)}
            </>
          ) : undefined
        }
      >
        {header.isPlaceholder ? null : flexRender(column.columnDef.header, header.getContext())}
      </TableHead>
    );
  };

  return (
    <div
      ref={root}
      data-slot="data-table"
      data-selectable={selectable || undefined}
      data-scrolled-start={scrolled.start || undefined}
      data-scrolled-end={scrolled.end || undefined}
      className={styles.root()}
    >
      <Table stickyHeader loading={status === "loading"} className={className}>
        <TableCaption className="sr-only">{caption}</TableCaption>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>{group.headers.map(headCell)}</TableRow>
          ))}
        </TableHeader>
        <TableBody skeletonRows={skeletonRows} columns={columns.length}>
          {body}
        </TableBody>
      </Table>
      {onCellsSave && changes.length > 0 ? (
        <div data-slot="data-table-save-bar" className={styles.saveBar()}>
          <span className={styles.saveCount()}>
            <span aria-hidden="true" className={styles.editedMark({ className: "me-0" })} />
            <span role="status">
              {changes.length} {changes.length === 1 ? "change" : "changes"}
            </span>
          </span>
          <span className={styles.saveActions()}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setEditing(null);
                setDrafts({});
              }}
            >
              Discard
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setEditing(null);
                setDrafts({});
                onCellsSave(changes);
              }}
            >
              Save changes
            </Button>
          </span>
        </div>
      ) : null}
    </div>
  );
}

function isRtl(element: HTMLElement): boolean {
  return element.closest("[dir]")?.getAttribute("dir") === "rtl";
}

/**
 * A row's expand button: a chevron that opens the row's detail panel or sub-rows, with
 * `aria-expanded`. A row that can't expand gets a gap of the same width, so names line up.
 */
export function DataTableRowExpand<Row>({ row, label }: DataTableRowExpandProps<Row>) {
  if (!row.getCanExpand()) return <span aria-hidden="true" className={styles.expandSpacer()} />;
  const expanded = row.getIsExpanded();
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      aria-expanded={expanded}
      onClick={() => row.toggleExpanded()}
      className={styles.expand()}
    >
      <Icon name={expanded ? "chevron-down" : "chevron-right"} className="rtl:-scale-x-100" />
    </Button>
  );
}

/**
 * The expand column: a button per row that opens its detail panel, named "Show details for" and
 * the row's name.
 */
export function expandColumn<Row>(
  nameOf: (row: Row) => string,
  label: (name: string) => string = (name) => `Show details for ${name}`,
): ColumnDef<Row> {
  return {
    id: "expand",
    enableSorting: false,
    enableHiding: false,
    enablePinning: false,
    size: 44,
    header: () => <span className="sr-only">Details</span>,
    cell: ({ row }) => <DataTableRowExpand row={row} label={label(nameOf(row.original))} />,
  };
}

/** "Expand all" and "Collapse all", for every row or group. */
export function DataTableExpandAll<Row>({ table, disabled }: DataTableExpandAllProps<Row>) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a group of two buttons, not a form fieldset
    <div role="group" aria-label="Rows" className={styles.toolbarGroup()}>
      <Button
        variant="ghost"
        size="sm"
        disabled={disabled || table.getIsAllRowsExpanded()}
        onClick={() => table.toggleAllRowsExpanded(true)}
      >
        Expand all
      </Button>
      <Button
        variant="ghost"
        size="sm"
        disabled={disabled || !table.getIsSomeRowsExpanded()}
        onClick={() => table.toggleAllRowsExpanded(false)}
      >
        Collapse all
      </Button>
    </div>
  );
}

/** The "Group by" select: a column to group rows by, or None. */
export function DataTableGroupBy<Row>({ table, columns, disabled }: DataTableGroupByProps<Row>) {
  const labelId = useId();
  const current = table.getState().grouping[0] ?? "none";
  return (
    <div className={styles.groupBy()}>
      <span id={labelId}>Group by</span>
      <Select
        size="sm"
        aria-labelledby={labelId}
        disabled={disabled}
        value={current}
        onValueChange={(value) => table.setGrouping(value === "none" ? [] : [value])}
      >
        <SelectItem value="none">None</SelectItem>
        {columns.map((id) => {
          const column = table.getColumn(id);
          return column ? (
            <SelectItem key={id} value={id}>
              {columnTitle(column)}
            </SelectItem>
          ) : null;
        })}
      </Select>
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
