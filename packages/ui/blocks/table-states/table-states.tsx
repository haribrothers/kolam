"use client";

import {
  type ColumnDef,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useState } from "react";
import { Avatar } from "../../src/avatar";
import { Button } from "../../src/button";
import { DataTable } from "../../src/data-table";
import { EmptyState } from "../../src/empty-state";
import { SegmentedControl } from "../../src/segmented-control";
import { type Customer, customers } from "./data";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const columns: ColumnDef<Customer>[] = [
  {
    accessorKey: "name",
    header: "Customer",
    cell: ({ row }) => (
      <span className="flex items-center gap-2">
        <Avatar name={row.original.name} size="sm" />
        {row.original.name}
      </span>
    ),
    meta: { title: "Customer" },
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
];

type Shown = "loaded" | "loading" | "error" | "empty";

const states = [
  { value: "loaded", label: "Loaded" },
  { value: "loading", label: "Loading" },
  { value: "error", label: "Error" },
  { value: "empty", label: "Empty" },
];

const noCustomers: Customer[] = [];

/**
 * The same table loading, failed and empty. Pick a state to see it; in your app the state
 * comes from your data request.
 */
export function TableStates() {
  const [shown, setShown] = useState<Shown>("loaded");
  const table = useReactTable({
    data: shown === "empty" ? noCustomers : customers,
    columns,
    initialState: { sorting: [{ id: "mrr", desc: true }] },
    getRowId: (customer) => customer.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });
  const status = shown === "loading" ? "loading" : shown === "error" ? "error" : "idle";
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface">
      <div className="flex flex-wrap items-center gap-3 border-border border-b p-3">
        <SegmentedControl
          aria-label="Table state"
          size="sm"
          options={states}
          value={shown}
          onValueChange={(value) => setShown(value as Shown)}
        />
      </div>
      <DataTable
        table={table}
        caption="Customers"
        status={status}
        skeletonRows={4}
        error={
          <EmptyState
            variant="error"
            title="Couldn’t load customers."
            description="Check your connection, then try again."
            action={
              <Button variant="outline" size="sm" onClick={() => setShown("loaded")}>
                Try again
              </Button>
            }
          />
        }
        empty={
          <EmptyState
            title="No customers yet."
            description="Customers appear here once they sign up."
            action={
              <Button size="sm" onClick={() => setShown("loaded")}>
                Add a customer
              </Button>
            }
          />
        }
      />
    </div>
  );
}
