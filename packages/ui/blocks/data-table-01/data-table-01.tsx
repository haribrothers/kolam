"use client";

import {
  type ColumnDef,
  type ColumnFiltersState,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type Row,
  type RowSelectionState,
  type SortingState,
  type Table as TanstackTable,
  useReactTable,
} from "@tanstack/react-table";
import { type ReactNode, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { type CsvColumn, downloadCsv, toCsv } from "../../lib/csv/csv";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../../src/alert-dialog";
import { Avatar } from "../../src/avatar";
import { Badge } from "../../src/badge";
import { Button } from "../../src/button";
import { Checkbox } from "../../src/checkbox";
import {
  columnTitle,
  DataTable,
  DataTableFacet,
  DataTableViewOptions,
  selectColumn,
  useColumnVisibility,
} from "../../src/data-table";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "../../src/drawer";
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from "../../src/dropdown-menu";
import { EmptyState } from "../../src/empty-state";
import { Icon } from "../../src/icon";
import { InputGroup } from "../../src/input-group";
import { Pagination } from "../../src/pagination";
import { RadioGroup, RadioGroupItem } from "../../src/radio-group";
import { SegmentedControl } from "../../src/segmented-control";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../src/table";
import { Toaster, toast } from "../../src/toast";
import {
  type Customer,
  type CustomerPlan,
  type CustomerStatus,
  customers as sampleCustomers,
  sampleSelection,
} from "./sample-data";

export interface DataTable01Facet {
  /** The column the facet filters: `status` or `plan`. */
  column: "status" | "plan";
  /** The chip's title, such as "Status". */
  label: string;
}

export interface DataTable01Props {
  /** The customers to show. Defaults to the 48 fictional sample customers. */
  data?: Customer[];
  /** `loading` shows skeleton rows and disables the toolbar; `error` shows "Couldn’t load customers." */
  status?: "idle" | "loading" | "error";
  /** Called by "Try again" in the error state. */
  onRetry?: () => void;
  /** Called with the ids to delete; without it the rows leave the local sample state. */
  onDelete?: (ids: string[]) => void;
  /** Called with the ids to export; without it the browser downloads customers.csv. */
  onExport?: (ids: string[]) => void;
  /** Called by "Add customer". */
  onAddCustomer?: () => void;
  /** The facet chips beside the search field. */
  facets?: DataTable01Facet[];
  /** Where the hidden columns are kept in localStorage. */
  storageKey?: string;
  /** The phone layout shown first below 640 px. */
  phoneLayout?: "cards" | "table";
  /** Renders only the rows in view and shows every row on one page, for long lists. */
  virtualize?: boolean;
}

const defaultFacets: DataTable01Facet[] = [
  { column: "status", label: "Status" },
  { column: "plan", label: "Plan" },
];

const statusOrder: CustomerStatus[] = ["Active", "Trial", "Past due", "Cancelled"];
const planOrder: CustomerPlan[] = ["Pro", "Team", "Business"];
const facetValues = { status: statusOrder, plan: planOrder } as const;

/** Each status has a dot colour and its word, so colour is never the only signal. */
const statusDot: Record<CustomerStatus, string> = {
  Active: "bg-success",
  Trial: "bg-info-text",
  "Past due": "bg-warning",
  Cancelled: "bg-faint-foreground",
};

const sortChoices = [
  {
    value: "mrr",
    label: "MRR, highest first",
    summary: "MRR, highest first",
    sorting: [{ id: "mrr", desc: true }],
  },
  {
    value: "name",
    label: "Name, A to Z",
    summary: "name, A to Z",
    sorting: [{ id: "customer", desc: false }],
  },
  {
    value: "lastActive",
    label: "Last active, most recent first",
    summary: "last active, most recent first",
    sorting: [{ id: "lastActive", desc: false }],
  },
] as const;

const noSubscription = () => () => {};

/** The visitor's own locale, and en-US on the server and in the first render, so the two agree. */
const useDeviceLocale = (): string | undefined =>
  useSyncExternalStore(
    noSubscription,
    () => undefined,
    () => "en-US",
  );

const money = (locale?: string) =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });

/** "1 customer", "2 customers". */
export const customerCount = (count: number) =>
  `${count} ${count === 1 ? "customer" : "customers"}`;

/** "1 seat", "64 seats". */
export const seatCount = (count: number) => `${count} ${count === 1 ? "seat" : "seats"}`;

/** The search: name or email containing the text, ignoring case; blank text matches everything. */
export function matchesSearch(customer: Customer, text: string): boolean {
  const query = text.trim().toLowerCase();
  if (!query) return true;
  return (
    customer.name.toLowerCase().includes(query) || customer.email.toLowerCase().includes(query)
  );
}

/** Whether a customer passes the search and every facet with values picked. */
export function matchesFilters(
  customer: Customer,
  search: string,
  picked: Partial<Record<"status" | "plan", string[]>>,
): boolean {
  if (!matchesSearch(customer, search)) return false;
  return (["status", "plan"] as const).every((column) => {
    const values = picked[column] ?? [];
    return values.length === 0 || values.includes(customer[column]);
  });
}

/** The phone summary line, such as "Sorted by MRR, highest first · 31 customers". */
export function summaryLine(sorting: SortingState, count: number): string {
  const sort = sorting[0];
  const choice = sortChoices.find(
    (c) => c.sorting[0].id === sort?.id && c.sorting[0].desc === sort?.desc,
  );
  const label = choice ? choice.summary : (sort?.id ?? "");
  return `${label ? `Sorted by ${label} · ` : ""}${customerCount(count)}`;
}

function StatusLabel({ status }: { status: CustomerStatus }) {
  return (
    <Badge variant="outline">
      <span aria-hidden="true" className={`size-1.5 rounded-full ${statusDot[status]}`} />
      {status}
    </Badge>
  );
}

/** Runs `action` when a menu item is chosen, under either primitive. */
const choose = (action: () => void) => ({ onClick: action, onSelect: action });

function RowActions({
  customer,
  onDelete,
}: {
  customer: Customer;
  onDelete: (ids: string[]) => void;
}) {
  return (
    <DropdownMenu
      align="end"
      trigger={
        <Button variant="ghost" size="icon" aria-label={`Actions for ${customer.name}`}>
          <Icon name="more-horizontal" />
        </Button>
      }
    >
      <DropdownMenuItem
        {...choose(() => {
          void navigator.clipboard?.writeText(customer.email);
          toast({ title: "Email copied." });
        })}
      >
        Copy email
      </DropdownMenuItem>
      <DropdownMenuItem {...choose(() => toast({ title: `Editing ${customer.name}.` }))}>
        Edit
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem variant="destructive" {...choose(() => onDelete([customer.id]))}>
        Delete
      </DropdownMenuItem>
    </DropdownMenu>
  );
}

function CustomerCell({ customer }: { customer: Customer }) {
  return (
    <div className="flex min-w-48 items-center gap-3">
      <Avatar name={customer.name} size="sm" />
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-medium text-foreground">{customer.name}</span>
        <span className="truncate text-muted-foreground text-xs">{customer.email}</span>
      </div>
    </div>
  );
}

function buildColumns(
  format: Intl.NumberFormat,
  onDelete: (ids: string[]) => void,
): ColumnDef<Customer>[] {
  return [
    selectColumn((customer) => customer.name),
    {
      id: "customer",
      accessorFn: (customer) => customer.name,
      header: "Customer",
      enableHiding: false,
      sortDescFirst: false,
      meta: { title: "Customer" },
      cell: ({ row }) => <CustomerCell customer={row.original} />,
    },
    {
      accessorKey: "status",
      header: "Status",
      enableSorting: false,
      filterFn: "arrIncludesSome",
      meta: { title: "Status" },
      cell: ({ row }) => <StatusLabel status={row.original.status} />,
    },
    {
      accessorKey: "plan",
      header: "Plan",
      enableSorting: false,
      filterFn: "arrIncludesSome",
      meta: { title: "Plan" },
    },
    {
      id: "mrr",
      // Customers with no MRR sort as 0.
      accessorFn: (customer) => customer.mrr ?? 0,
      header: "MRR",
      sortDescFirst: true,
      meta: { title: "MRR", numeric: true },
      cell: ({ row }) => (
        <span className="font-mono">
          {row.original.mrr === null ? "—" : format.format(row.original.mrr)}
        </span>
      ),
    },
    {
      accessorKey: "seats",
      header: "Seats",
      sortDescFirst: true,
      meta: { title: "Seats", numeric: true },
      cell: ({ row }) => <span className="font-mono">{row.original.seats}</span>,
    },
    {
      id: "lastActive",
      accessorFn: (customer) => customer.lastActiveMinutes,
      header: "Last active",
      sortDescFirst: false,
      meta: { title: "Last active" },
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-muted-foreground">{row.original.lastActive}</span>
      ),
    },
    {
      id: "actions",
      enableSorting: false,
      enableHiding: false,
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <RowActions customer={row.original} onDelete={onDelete} />
        </div>
      ),
    },
  ];
}

/** The CSV value of each column: plain numbers for MRR and seats, the name for the customer. */
function csvColumns(table: TanstackTable<Customer>): CsvColumn<Customer>[] {
  const values: Record<string, (customer: Customer) => string | number | null> = {
    customer: (c) => c.name,
    status: (c) => c.status,
    plan: (c) => c.plan,
    mrr: (c) => c.mrr,
    seats: (c) => c.seats,
    lastActive: (c) => c.lastActive,
  };
  return table
    .getVisibleLeafColumns()
    .filter((column) => values[column.id])
    .map((column) => ({
      header: columnTitle(column),
      value: values[column.id] as (customer: Customer) => string | number | null,
    }));
}

/** Whether the viewport is narrower than 640 px. */
function usePhone(): boolean {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 639px)");
    const update = () => setPhone(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return phone;
}

const layoutKey = "kolam-data-table-01-layout";

/**
 * The phone layout the person picked this session, kept when the phone turns to landscape.
 * Without a pick it is `initial`.
 */
function useChosenLayout(initial: "cards" | "table") {
  const [layout, setLayout] = useState<"cards" | "table">(initial);
  const [chosen, setChosen] = useState(false);
  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(layoutKey);
      if (saved === "cards" || saved === "table") {
        setLayout(saved);
        setChosen(true);
      }
    } catch {
      // Storage unavailable: the pick lasts until the page reloads.
    }
  }, []);
  const choose = (next: "cards" | "table") => {
    setLayout(next);
    setChosen(true);
    try {
      window.sessionStorage.setItem(layoutKey, next);
    } catch {
      // Storage unavailable: the pick lasts until the page reloads.
    }
  };
  return { layout, chosen, choose };
}

/**
 * A customer list for a CRM: search, Status and Plan facets, sorting, pages of 8, 20 or 50 rows,
 * row selection with a bulk bar, a column picker, row actions, CSV export, and loading, error and
 * empty states. Below 640 px it shows cards or a compact table, with filters and sorting in a
 * bottom sheet. It ships with fictional sample data.
 */
export function DataTable01({
  data: incoming = sampleCustomers,
  status = "idle",
  onRetry,
  onDelete,
  onExport,
  onAddCustomer,
  facets = defaultFacets,
  storageKey = "kolam-data-table-01-columns",
  phoneLayout = "cards",
  virtualize = false,
}: DataTable01Props) {
  const [data, setData] = useState(incoming);
  useEffect(() => setData(incoming), [incoming]);
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<Partial<Record<"status" | "plan", string[]>>>({});
  const [sorting, setSorting] = useState<SortingState>([{ id: "mrr", desc: true }]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>(() =>
    incoming === sampleCustomers ? Object.fromEntries(sampleSelection.map((id) => [id, true])) : {},
  );
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: virtualize ? Math.max(1, incoming.length) : 8,
  });
  const [columnVisibility, setColumnVisibility] = useColumnVisibility(storageKey);
  const [pendingDelete, setPendingDelete] = useState<string[] | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const locale = useDeviceLocale();
  const format = useMemo(() => money(locale), [locale]);
  const columns = useMemo(() => buildColumns(format, setPendingDelete), [format]);

  const columnFilters: ColumnFiltersState = useMemo(
    () =>
      (["status", "plan"] as const).flatMap((column) =>
        (picked[column]?.length ?? 0) > 0 ? [{ id: column, value: picked[column] }] : [],
      ),
    [picked],
  );
  const globalFilter = search.trim();

  const table = useReactTable({
    data,
    columns,
    state: { sorting, rowSelection, columnVisibility, columnFilters, globalFilter, pagination },
    getRowId: (customer) => customer.id,
    onSortingChange: (next) => {
      setSorting(next);
      setPagination((current) => ({ ...current, pageIndex: 0 }));
    },
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: setPagination,
    globalFilterFn: (row, _column, text: string) => matchesSearch(row.original, text),
    enableSortingRemoval: false,
    autoResetPageIndex: false,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const filtered = table.getPrePaginationRowModel().rows;
  const filtering = globalFilter !== "" || columnFilters.length > 0;
  const selectedIds = Object.keys(rowSelection).filter((id) => rowSelection[id]);
  const busy = status === "loading";
  const pageCount = Math.max(1, table.getPageCount());

  // Filters always start again from page 1.
  const resetPage = () => setPagination((current) => ({ ...current, pageIndex: 0 }));
  const setFacet = (column: "status" | "plan", values: string[]) => {
    setPicked((current) => ({ ...current, [column]: values }));
    resetPage();
  };
  const clearFilters = () => {
    setSearch("");
    setPicked({});
    resetPage();
  };

  // A polite announcement of the new total whenever the filters change it.
  const [announcement, setAnnouncement] = useState("");
  const firstCount = useRef(true);
  useEffect(() => {
    if (firstCount.current) {
      firstCount.current = false;
      return;
    }
    setAnnouncement(customerCount(filtered.length));
  }, [filtered.length]);

  const exportRows = (rows: Row<Customer>[]) => {
    const ids = rows.map((row) => row.id);
    if (onExport) return onExport(ids);
    downloadCsv(
      "customers.csv",
      toCsv(
        rows.map((row) => row.original),
        csvColumns(table),
      ),
    );
  };
  const exportSelected = () => {
    const inOrder = filtered.filter((row) => row.getIsSelected());
    const shown = new Set(inOrder.map((row) => row.id));
    const hidden = table
      .getCoreRowModel()
      .rows.filter((row) => row.getIsSelected() && !shown.has(row.id));
    exportRows([...inOrder, ...hidden]);
  };

  const clearSelection = () => {
    setRowSelection({});
    requestAnimationFrame(() =>
      root.current
        ?.querySelector<HTMLElement>('[role="checkbox"][aria-label="Select all rows"]')
        ?.focus(),
    );
  };

  const confirmDelete = () => {
    const ids = pendingDelete ?? [];
    if (onDelete) onDelete(ids);
    else setData((current) => current.filter((customer) => !ids.includes(customer.id)));
    setRowSelection((current) =>
      Object.fromEntries(Object.entries(current).filter(([id]) => !ids.includes(id))),
    );
    setPendingDelete(null);
    toast({ title: `Deleted ${customerCount(ids.length)}.` });
  };

  const phone = usePhone();
  const { layout, chosen, choose: chooseLayout } = useChosenLayout(phoneLayout);
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  // A layout picked on a phone stays when the phone turns to landscape.
  const phoneView = phone || (chosen && !wide);

  const emptyState = filtering ? (
    <EmptyState
      variant="no-results"
      title="No customers match these filters."
      action={
        <Button variant="outline" onClick={clearFilters}>
          Clear filters
        </Button>
      }
    />
  ) : (
    <EmptyState
      title="No customers yet."
      action={<Button onClick={onAddCustomer}>Add customer</Button>}
    />
  );
  const errorState = (
    <EmptyState
      variant="error"
      title="Couldn’t load customers."
      action={
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      }
    />
  );

  const deleteCount = pendingDelete?.length ?? 0;
  const dialog = (
    <AlertDialog
      destructive
      open={pendingDelete !== null}
      onOpenChange={(open) => {
        if (!open) setPendingDelete(null);
      }}
      onConfirm={confirmDelete}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{`Delete ${customerCount(deleteCount)}?`}</AlertDialogTitle>
          <AlertDialogDescription>
            They’re removed from this table. This sample data isn’t saved anywhere.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel />
          <AlertDialogAction>Delete customers</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
  const live = (
    <p aria-live="polite" className="sr-only">
      {announcement}
    </p>
  );

  if (phoneView) {
    return (
      <div ref={root} data-slot="data-table-01" className="flex w-full flex-col">
        <PhoneView
          table={table}
          data={data}
          search={search}
          onSearch={(text) => {
            setSearch(text);
            resetPage();
          }}
          picked={picked}
          onApply={(next, nextSorting) => {
            setPicked(next);
            setSorting(nextSorting);
            resetPage();
          }}
          sorting={sorting}
          layout={layout}
          onLayout={chooseLayout}
          format={format}
          busy={busy}
          status={status}
          emptyState={emptyState}
          errorState={errorState}
          onDelete={setPendingDelete}
          onAddCustomer={onAddCustomer}
        />
        {live}
        {dialog}
        <Toaster position="bottom-center" />
      </div>
    );
  }

  return (
    <div ref={root} data-slot="data-table-01" className="flex w-full flex-col gap-4">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="h3 text-foreground">Customers</h2>
          <p className="text-muted-foreground text-sm">
            Sample data · block <code className="font-mono">data-table-01</code>
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" disabled={busy} onClick={() => exportRows(filtered)}>
            Export CSV
          </Button>
          <Button disabled={busy} onClick={onAddCustomer}>
            Add customer
          </Button>
        </div>
      </header>
      <section
        aria-label="Customers"
        className="overflow-hidden rounded-card border border-border bg-surface"
      >
        <div className="flex flex-wrap items-center gap-2 p-3">
          <InputGroup
            size="sm"
            aria-label="Filter customers"
            placeholder="Filter customers…"
            value={search}
            disabled={busy}
            onChange={(event) => {
              setSearch(event.target.value);
              resetPage();
            }}
            start={<Icon name="search" />}
            className="w-full sm:w-72"
          />
          {facets.map((facet) => (
            <DataTableFacet
              key={facet.column}
              title={facet.label}
              disabled={busy}
              options={facetValues[facet.column].map((value) => ({
                value,
                label: value,
                count: data.filter((customer) => customer[facet.column] === value).length,
              }))}
              selected={picked[facet.column] ?? []}
              onSelectedChange={(values) => setFacet(facet.column, values)}
            />
          ))}
          {filtering ? (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Reset
            </Button>
          ) : null}
          <div className="ms-auto">
            <DataTableViewOptions table={table} disabled={busy} />
          </div>
        </div>
        {selectedIds.length > 0 ? (
          <div
            data-slot="selection-bar"
            className="flex items-center justify-between gap-3 bg-foreground px-3 py-2 text-background"
          >
            <p className="font-medium text-sm">{`${customerCount(selectedIds.length)} selected`}</p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={exportSelected}
                className="border-background/30 bg-transparent text-background hover:bg-background/10"
              >
                Export
              </Button>
              <Button variant="destructive" size="sm" onClick={() => setPendingDelete(selectedIds)}>
                Delete
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={clearSelection}
                className="text-background hover:bg-background/10 hover:text-background"
              >
                Clear
              </Button>
            </div>
          </div>
        ) : null}
        <DataTable
          table={table}
          caption="Customers"
          status={status}
          skeletonRows={pagination.pageSize > 50 ? 8 : pagination.pageSize}
          error={errorState}
          empty={emptyState}
          virtualize={virtualize}
          className={virtualize ? "max-h-140 border-border border-t" : "border-border border-t"}
        />
        <footer className="flex flex-wrap items-center justify-between gap-3 border-border border-t px-3 py-2">
          <p className="text-muted-foreground text-sm">
            {`${selectedIds.length} of ${data.length} rows selected`}
          </p>
          {virtualize ? null : (
            <Pagination
              variant="compact"
              aria-label="Customer pages"
              page={pagination.pageIndex + 1}
              pageCount={pageCount}
              onPageChange={(page) =>
                setPagination((current) => ({ ...current, pageIndex: page - 1 }))
              }
              pageSize={pagination.pageSize}
              pageSizeOptions={[8, 20, 50]}
              onPageSizeChange={(pageSize) => setPagination({ pageIndex: 0, pageSize })}
            />
          )}
        </footer>
      </section>
      {live}
      {dialog}
      <Toaster />
    </div>
  );
}

interface PhoneViewProps {
  table: TanstackTable<Customer>;
  data: Customer[];
  search: string;
  onSearch: (text: string) => void;
  picked: Partial<Record<"status" | "plan", string[]>>;
  onApply: (picked: Partial<Record<"status" | "plan", string[]>>, sorting: SortingState) => void;
  sorting: SortingState;
  layout: "cards" | "table";
  onLayout: (layout: "cards" | "table") => void;
  format: Intl.NumberFormat;
  busy: boolean;
  status: "idle" | "loading" | "error";
  emptyState: ReactNode;
  errorState: ReactNode;
  onDelete: (ids: string[]) => void;
  onAddCustomer?: () => void;
}

/** The phone layout: cards or a compact table, a summary line and filters in a bottom sheet. */
function PhoneView({
  table,
  data,
  search,
  onSearch,
  picked,
  onApply,
  sorting,
  layout,
  onLayout,
  format,
  busy,
  status,
  emptyState,
  errorState,
  onDelete,
  onAddCustomer,
}: PhoneViewProps) {
  const rows = table.getPrePaginationRowModel().rows;
  const pickedCount = (picked.status?.length ?? 0) + (picked.plan?.length ?? 0);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(picked);
  const currentSort =
    sortChoices.find(
      (c) => c.sorting[0].id === sorting[0]?.id && c.sorting[0].desc === sorting[0]?.desc,
    )?.value ?? "mrr";
  const [draftSort, setDraftSort] = useState<string>(currentSort);
  const draftCount = data.filter((customer) => matchesFilters(customer, search, draft)).length;
  const toggle = (column: "status" | "plan", value: string, on: boolean) =>
    setDraft((current) => {
      const values = new Set(current[column] ?? []);
      if (on) values.add(value);
      else values.delete(value);
      return { ...current, [column]: facetValues[column].filter((v) => values.has(v)) };
    });

  let list: ReactNode;
  if (status === "error") list = errorState;
  else if (status === "loading") list = <p className="text-muted-foreground text-sm">Loading…</p>;
  else if (rows.length === 0) list = emptyState;
  else if (layout === "cards") {
    list = (
      <ul aria-label="Customers" className="flex flex-col gap-2">
        {rows.map((row) => {
          const customer = row.original;
          return (
            <li
              key={row.id}
              className="flex items-center gap-3 rounded-xl bg-surface p-3 text-foreground"
            >
              <Avatar name={customer.name} size="md" />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-medium">{customer.name}</span>
                  <span className="font-mono text-sm">
                    {customer.mrr === null ? "—" : format.format(customer.mrr)}
                  </span>
                </div>
                <p className="flex items-center gap-1.5 text-muted-foreground text-xs">
                  <span
                    aria-hidden="true"
                    className={`size-1.5 rounded-full ${statusDot[customer.status]}`}
                  />
                  <span className="text-foreground">{customer.status}</span>
                  <span>{`· ${customer.plan} · ${seatCount(customer.seats)}`}</span>
                </p>
              </div>
              <RowActions customer={customer} onDelete={onDelete} />
            </li>
          );
        })}
      </ul>
    );
  } else {
    list = (
      <Table className="rounded-xl bg-surface" density="compact">
        <TableCaption className="sr-only">Customers</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Customer</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Plan</TableHead>
            <TableHead numeric sort={sorting[0]?.id === "mrr" ? "descending" : undefined}>
              <span className="inline-flex items-center gap-1">
                MRR
                {sorting[0]?.id === "mrr" ? <Icon name="arrow-down" /> : null}
              </span>
            </TableHead>
            <TableHead numeric>Seats</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell className="whitespace-nowrap font-medium">{row.original.name}</TableCell>
              <TableCell>
                <StatusLabel status={row.original.status} />
              </TableCell>
              <TableCell>{row.original.plan}</TableCell>
              <TableCell numeric className="font-mono">
                {row.original.mrr === null ? "—" : format.format(row.original.mrr)}
              </TableCell>
              <TableCell numeric className="font-mono">
                {row.original.seats}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  }

  return (
    <div className="flex flex-col gap-3 pb-[calc(env(safe-area-inset-bottom)+--spacing(20))]">
      <header className="flex items-center justify-between gap-3">
        <h2 className="h3 text-foreground">Customers</h2>
        <SegmentedControl
          size="sm"
          aria-label="Layout"
          value={layout}
          onValueChange={(value) => onLayout(value === "table" ? "table" : "cards")}
          options={[
            { value: "cards", label: "Cards" },
            { value: "table", label: "Table" },
          ]}
        />
      </header>
      <div className="flex gap-2">
        <InputGroup
          aria-label="Filter customers"
          placeholder="Filter customers…"
          value={search}
          disabled={busy}
          onChange={(event) => onSearch(event.target.value)}
          start={<Icon name="search" />}
          className="min-w-0 flex-1"
        />
        <Drawer
          open={open}
          onOpenChange={(next) => {
            if (next) {
              setDraft(picked);
              setDraftSort(currentSort);
            }
            setOpen(next);
          }}
        >
          <DrawerTrigger disabled={busy}>
            {pickedCount > 0 ? `Filters · ${pickedCount}` : "Filters"}
          </DrawerTrigger>
          <DrawerContent aria-label="Filters">
            <DrawerHeader>
              <DrawerTitle>Filters</DrawerTitle>
            </DrawerHeader>
            <DrawerBody className="flex flex-col gap-5">
              <fieldset className="flex flex-col gap-1">
                <legend className="mb-1 font-medium text-sm">Status</legend>
                {statusOrder.map((value) => (
                  <div key={value} className="flex min-h-touch-min items-center justify-between">
                    <Checkbox
                      label={value}
                      checked={draft.status?.includes(value) ?? false}
                      onCheckedChange={(on) => toggle("status", value, on)}
                    />
                    <span className="font-mono text-muted-foreground text-xs">
                      {data.filter((customer) => customer.status === value).length}
                    </span>
                  </div>
                ))}
              </fieldset>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 font-medium text-sm">Plan</legend>
                <div className="flex flex-wrap gap-2">
                  {planOrder.map((value) => {
                    const on = draft.plan?.includes(value) ?? false;
                    return (
                      <Button
                        key={value}
                        variant="outline"
                        size="sm"
                        aria-pressed={on}
                        onClick={() => toggle("plan", value, !on)}
                        className={
                          on
                            ? "rounded-full border-foreground"
                            : "rounded-full border-input border-dashed"
                        }
                      >
                        {value}
                      </Button>
                    );
                  })}
                </div>
              </fieldset>
              <div className="flex flex-col gap-2">
                <p id="data-table-01-sort" className="font-medium text-sm">
                  Sort by
                </p>
                <RadioGroup
                  aria-labelledby="data-table-01-sort"
                  value={draftSort}
                  onValueChange={setDraftSort}
                >
                  {sortChoices.map((choice) => (
                    <RadioGroupItem key={choice.value} value={choice.value} label={choice.label} />
                  ))}
                </RadioGroup>
              </div>
            </DrawerBody>
            <DrawerFooter className="flex-row">
              <Button
                variant="outline"
                onClick={() => {
                  setDraft({});
                  setDraftSort("mrr");
                }}
              >
                Reset
              </Button>
              <Button
                className="flex-1"
                onClick={() => {
                  const choice = sortChoices.find((c) => c.value === draftSort) ?? sortChoices[0];
                  onApply(draft, [...choice.sorting]);
                  setOpen(false);
                }}
              >
                {`Show ${customerCount(draftCount)}`}
              </Button>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      </div>
      <p className="text-muted-foreground text-sm">{summaryLine(sorting, rows.length)}</p>
      {list}
      <Button
        onClick={onAddCustomer}
        startIcon={<Icon name="plus" />}
        className="fixed end-4 bottom-[calc(env(safe-area-inset-bottom)+--spacing(4))] z-10 rounded-full shadow-overlay"
      >
        Add customer
      </Button>
    </div>
  );
}
