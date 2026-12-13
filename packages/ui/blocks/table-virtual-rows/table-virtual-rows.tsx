"use client";

import {
  type ColumnDef,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { DataTable } from "../../src/data-table";
import { type Customer, customers } from "./data";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const count = new Intl.NumberFormat("en-US");

const columns: ColumnDef<Customer>[] = [
  {
    accessorKey: "id",
    header: "ID",
    enableSorting: false,
    cell: ({ getValue }) => (
      <span className="font-mono text-muted-foreground">{getValue<string>()}</span>
    ),
    meta: { title: "ID" },
  },
  {
    accessorKey: "name",
    header: "Customer",
    cell: ({ getValue }) => <span className="whitespace-nowrap">{getValue<string>()}</span>,
    meta: { title: "Customer" },
  },
  {
    accessorKey: "email",
    header: "Email",
    enableSorting: false,
    cell: ({ getValue }) => <span className="text-muted-foreground">{getValue<string>()}</span>,
    meta: { title: "Email" },
  },
  { accessorKey: "status", header: "Status", meta: { title: "Status" } },
  { accessorKey: "plan", header: "Plan", meta: { title: "Plan" } },
  {
    accessorKey: "mrr",
    header: "MRR",
    sortingFn: (a, b) => (a.original.mrr ?? 0) - (b.original.mrr ?? 0),
    cell: ({ row }) => (row.original.mrr === null ? "—" : money.format(row.original.mrr)),
    meta: { title: "MRR", numeric: true },
  },
  { accessorKey: "seats", header: "Seats", meta: { title: "Seats", numeric: true } },
];

/**
 * 10,000 customers in one scrolling list. Only the rows in view are in the page, so sorting
 * and scrolling stay quick.
 */
export function TableVirtualRows() {
  const table = useReactTable({
    data: customers,
    columns,
    getRowId: (customer) => customer.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface">
      <div className="flex flex-wrap items-center gap-3 border-border border-b p-3">
        <p className="text-muted-foreground text-sm">
          {count.format(customers.length)} customers. Sort any column; only the rows in view render.
        </p>
      </div>
      <DataTable table={table} caption="All customers" virtualize className="h-96" />
    </div>
  );
}
