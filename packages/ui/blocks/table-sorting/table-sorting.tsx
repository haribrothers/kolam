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

const planRank = { Pro: 0, Team: 1, Business: 2 } as const;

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
    accessorKey: "plan",
    header: "Plan",
    // Plans sort by size, not by name.
    sortingFn: (a, b) => planRank[a.original.plan] - planRank[b.original.plan],
    meta: { title: "Plan" },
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
  {
    accessorKey: "mrr",
    header: "MRR",
    sortingFn: (a, b) => (a.original.mrr ?? 0) - (b.original.mrr ?? 0),
    cell: ({ row }) => (row.original.mrr === null ? "—" : money.format(row.original.mrr)),
    meta: { title: "MRR", numeric: true },
  },
  { accessorKey: "seats", header: "Seats", meta: { title: "Seats", numeric: true } },
];

const titles: Record<string, string> = {
  customer: "name",
  plan: "plan",
  status: "status",
  mrr: "MRR",
  seats: "seats",
};

/** "Sorted by plan, largest first, then MRR, highest first." */
function sortSummary(sorting: SortingState): string {
  if (sorting.length === 0) return "Not sorted.";
  const parts = sorting.map(({ id, desc }) => {
    const numeric = id === "mrr" || id === "seats" || id === "plan";
    const order = numeric ? (desc ? "highest first" : "lowest first") : desc ? "Z to A" : "A to Z";
    return `${titles[id] ?? id}, ${order}`;
  });
  return `Sorted by ${parts.join(", then ")}.`;
}

/** Sort by several columns: a click sorts by one, Shift with a click adds the next. */
export function TableSorting() {
  const [sorting, setSorting] = useState<SortingState>([
    { id: "plan", desc: true },
    { id: "mrr", desc: true },
  ]);
  const table = useReactTable({
    data: customers,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    enableMultiSort: true,
    maxMultiSortColCount: 3,
    initialState: { pagination: { pageIndex: 0, pageSize: 6 } },
    getRowId: (customer) => customer.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-border border-b px-3 py-2 text-sm">
        <p aria-live="polite">{sortSummary(sorting)}</p>
        <span className="flex items-center gap-3">
          <span className="text-muted-foreground text-xs">Shift-click a heading to add it</span>
          <Button
            variant="ghost"
            size="sm"
            disabled={sorting.length === 0}
            onClick={() => setSorting([])}
          >
            Clear sort
          </Button>
        </span>
      </div>
      <DataTable table={table} caption="Customers" skeletonRows={6} />
    </div>
  );
}
