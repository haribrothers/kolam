"use client";

import {
  type ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Avatar } from "../../src/avatar";
import { DataTable, DataTableViewOptions, useColumnVisibility } from "../../src/data-table";
import { type Customer, type CustomerStatus, customers } from "./data";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/** Each status has a dot colour and its word, so colour is never the only signal. */
const statusDot: Record<CustomerStatus, string> = {
  Active: "bg-success",
  Trial: "bg-info-text",
  "Past due": "bg-warning",
  Cancelled: "bg-faint-foreground",
};

const columns: ColumnDef<Customer>[] = [
  {
    id: "customer",
    accessorKey: "name",
    header: "Customer",
    // The first column can't be hidden, so a row always says whose it is.
    enableHiding: false,
    cell: ({ row }) => (
      <span className="flex items-center gap-3">
        <Avatar name={row.original.name} size="md" />
        <span className="flex min-w-0 flex-col">
          <span className="font-medium">{row.original.name}</span>
          <span className="text-muted-foreground text-xs">{row.original.email}</span>
        </span>
      </span>
    ),
    meta: { title: "Customer" },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <span className="inline-flex items-center gap-2">
        <span
          aria-hidden="true"
          className={`size-2 rounded-full ${statusDot[row.original.status]}`}
        />
        {row.original.status}
      </span>
    ),
    meta: { title: "Status" },
  },
  { accessorKey: "plan", header: "Plan", meta: { title: "Plan" } },
  {
    accessorKey: "mrr",
    header: "MRR",
    sortingFn: (a, b) => (a.original.mrr ?? 0) - (b.original.mrr ?? 0),
    cell: ({ row }) => (row.original.mrr === null ? "—" : money.format(row.original.mrr)),
    meta: { title: "MRR", numeric: true },
  },
  { accessorKey: "seats", header: "Seats", meta: { title: "Seats", numeric: true } },
  { accessorKey: "country", header: "Country", meta: { title: "Country" } },
  {
    accessorKey: "signedUp",
    header: "Signed up",
    enableSorting: false,
    meta: { title: "Signed up" },
  },
  {
    accessorKey: "lastActive",
    header: "Last active",
    enableSorting: false,
    meta: { title: "Last active" },
  },
];

/** The View menu hides and shows columns, and the choice is kept in localStorage. */
export function TableColumnVisibility({
  storageKey = "kolam-table-column-visibility-columns",
}: {
  /** Where the hidden column ids are kept in localStorage. */
  storageKey?: string;
}) {
  const [columnVisibility, setColumnVisibility] = useColumnVisibility(storageKey);
  const table = useReactTable({
    data: customers,
    columns,
    state: { columnVisibility },
    onColumnVisibilityChange: setColumnVisibility,
    initialState: {
      sorting: [{ id: "mrr", desc: true }],
      pagination: { pageIndex: 0, pageSize: 5 },
    },
    getRowId: (customer) => customer.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });
  const hidden = table.getAllLeafColumns().filter((column) => !column.getIsVisible()).length;
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-border border-b p-3">
        <p className="text-muted-foreground text-sm">
          {hidden === 0
            ? "Every column shows"
            : `${hidden} ${hidden === 1 ? "column" : "columns"} hidden`}
        </p>
        <DataTableViewOptions table={table} />
      </div>
      <DataTable table={table} caption="Customers" skeletonRows={5} />
    </div>
  );
}
