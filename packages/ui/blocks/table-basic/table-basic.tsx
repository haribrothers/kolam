"use client";

import {
  type ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { useState } from "react";
import { Avatar } from "../../src/avatar";
import { Button } from "../../src/button";
import { DataTable } from "../../src/data-table";
import { Icon } from "../../src/icon";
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
    // Customers with no MRR sort as 0.
    sortingFn: (a, b) => (a.original.mrr ?? 0) - (b.original.mrr ?? 0),
    cell: ({ row }) => (row.original.mrr === null ? "—" : money.format(row.original.mrr)),
    meta: { title: "MRR", numeric: true },
  },
  { accessorKey: "seats", header: "Seats", meta: { title: "Seats", numeric: true } },
  {
    accessorKey: "lastActive",
    header: "Last active",
    enableSorting: false,
    cell: ({ row }) => <span className="text-muted-foreground">{row.original.lastActive}</span>,
    meta: { title: "Last active" },
  },
];

/** Columns, a sort on MRR and pages of five: the starting point for every other example. */
export function TableBasic() {
  const [sorting, setSorting] = useState<SortingState>([{ id: "mrr", desc: true }]);
  const table = useReactTable({
    data: customers,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    enableSortingRemoval: false,
    initialState: { pagination: { pageIndex: 0, pageSize: 5 } },
    getRowId: (customer) => customer.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });
  const page = table.getState().pagination.pageIndex + 1;
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface">
      <DataTable table={table} caption="Customers" skeletonRows={5} />
      <div className="flex items-center justify-between gap-3 border-border border-t px-3 py-2 text-sm">
        <span className="text-muted-foreground">{customers.length} customers</span>
        <span className="flex items-center gap-1">
          <span className="me-2 text-muted-foreground">
            Page {page} of {table.getPageCount()}
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Previous page"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          >
            <Icon name="chevron-left" className="rtl:-scale-x-100" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next page"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            <Icon name="chevron-right" className="rtl:-scale-x-100" />
          </Button>
        </span>
      </div>
    </div>
  );
}
