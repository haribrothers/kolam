"use client";

import {
  type ColumnDef,
  type ColumnPinningState,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useDeferredValue, useState } from "react";
import { Avatar } from "../../src/avatar";
import { Button } from "../../src/button";
import { DataTable, DataTableViewOptions } from "../../src/data-table";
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
    enableHiding: false,
    cell: ({ row }) => (
      <span className="flex min-w-52 items-center gap-3">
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
  { accessorKey: "owner", header: "Owner", meta: { title: "Owner" } },
  { accessorKey: "health", header: "Health", meta: { title: "Health" } },
  {
    id: "actions",
    enableSorting: false,
    enableHiding: false,
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <Button variant="ghost" size="icon" aria-label={`Actions for ${row.original.name}`}>
        <Icon name="more-horizontal" />
      </Button>
    ),
    meta: { title: "Actions" },
  },
];

/**
 * The customer stays on the left and the row actions on the right while the middle scrolls.
 * Each heading's menu pins, unpins or hides its column.
 */
export function TablePinnedColumns() {
  const [text, setText] = useState("");
  const query = useDeferredValue(text.trim().toLowerCase());
  const [columnPinning, setColumnPinning] = useState<ColumnPinningState>({
    left: ["customer"],
    right: ["actions"],
  });
  const table = useReactTable({
    data: customers,
    columns,
    state: { columnPinning, globalFilter: query },
    onColumnPinningChange: setColumnPinning,
    globalFilterFn: (row, _column, value: string) =>
      `${row.original.name} ${row.original.email}`.toLowerCase().includes(value),
    initialState: { sorting: [{ id: "mrr", desc: true }] },
    getRowId: (customer) => customer.id,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });
  const pinned = (columnPinning.left?.length ?? 0) + (columnPinning.right?.length ?? 0);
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
          className="w-full max-w-60"
        />
        <span className="ms-auto text-muted-foreground text-sm">
          {pinned === 1 ? "1 column pinned" : `${pinned} columns pinned`}
        </span>
        <DataTableViewOptions table={table} />
      </div>
      <DataTable
        table={table}
        caption="Customers"
        columnMenu
        className="max-h-96 [&_table]:min-w-300"
      />
    </div>
  );
}
