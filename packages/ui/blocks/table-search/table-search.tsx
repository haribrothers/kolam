"use client";

import {
  type ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useDeferredValue, useState } from "react";
import { Avatar } from "../../src/avatar";
import { Button } from "../../src/button";
import { DataTable } from "../../src/data-table";
import { EmptyState } from "../../src/empty-state";
import { Icon } from "../../src/icon";
import { Input } from "../../src/input";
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
    sortingFn: (a, b) => (a.original.mrr ?? 0) - (b.original.mrr ?? 0),
    cell: ({ row }) => (row.original.mrr === null ? "—" : money.format(row.original.mrr)),
    meta: { title: "MRR", numeric: true },
  },
];

/** A row matches when its name or email holds the text, ignoring case; blank text matches all. */
export function matchesSearch(customer: Customer, text: string): boolean {
  const query = text.trim().toLowerCase();
  if (!query) return true;
  return `${customer.name} ${customer.email}`.toLowerCase().includes(query);
}

/** A text filter over name and email that narrows the rows as you type. */
export function TableSearch() {
  const [text, setText] = useState("");
  const query = useDeferredValue(text);
  const table = useReactTable({
    data: customers,
    columns,
    state: { globalFilter: query },
    globalFilterFn: (row, _column, value: string) => matchesSearch(row.original, value),
    initialState: {
      sorting: [{ id: "mrr", desc: true }],
      pagination: { pageIndex: 0, pageSize: 5 },
    },
    getRowId: (customer) => customer.id,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });
  const count = table.getFilteredRowModel().rows.length;
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface">
      <div className="flex flex-wrap items-center gap-3 border-border border-b p-3">
        <Input
          type="search"
          size="sm"
          aria-label="Filter customers"
          placeholder="Filter customers…"
          start={<Icon name="search" />}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="w-full max-w-64"
        />
        <p role="status" className="ms-auto text-muted-foreground text-sm">
          {count} {count === 1 ? "customer" : "customers"}
        </p>
      </div>
      <DataTable
        table={table}
        caption="Customers"
        skeletonRows={5}
        empty={
          <EmptyState
            variant="no-results"
            title="No customers match this filter."
            action={
              <Button variant="outline" size="sm" onClick={() => setText("")}>
                Clear filter
              </Button>
            }
          />
        }
      />
    </div>
  );
}
