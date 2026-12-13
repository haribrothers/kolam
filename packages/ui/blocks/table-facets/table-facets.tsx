"use client";

import {
  type ColumnDef,
  type ColumnFiltersState,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { Avatar } from "../../src/avatar";
import { Button } from "../../src/button";
import { DataTable, DataTableFacet } from "../../src/data-table";
import { EmptyState } from "../../src/empty-state";
import { type Customer, type CustomerPlan, type CustomerStatus, customers } from "./data";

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

const statuses: CustomerStatus[] = ["Active", "Trial", "Past due", "Cancelled"];
const plans: CustomerPlan[] = ["Pro", "Team", "Business"];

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
    filterFn: "arrIncludesSome",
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
  { accessorKey: "plan", header: "Plan", filterFn: "arrIncludesSome", meta: { title: "Plan" } },
  {
    accessorKey: "mrr",
    header: "MRR",
    sortingFn: (a, b) => (a.original.mrr ?? 0) - (b.original.mrr ?? 0),
    cell: ({ row }) => (row.original.mrr === null ? "—" : money.format(row.original.mrr)),
    meta: { title: "MRR", numeric: true },
  },
];

/** How many customers have each value of a column. */
const countsOf = <Key extends "status" | "plan">(key: Key, values: readonly Customer[Key][]) =>
  values.map((value) => ({
    value,
    label: value,
    count: customers.filter((customer) => customer[key] === value).length,
  }));

/** Status and Plan facet chips with row counts; rows must match both. */
export function TableFacets() {
  const [status, setStatus] = useState<string[]>(["Active", "Trial"]);
  const [plan, setPlan] = useState<string[]>([]);
  const columnFilters = useMemo<ColumnFiltersState>(
    () => [
      ...(status.length > 0 ? [{ id: "status", value: status }] : []),
      ...(plan.length > 0 ? [{ id: "plan", value: plan }] : []),
    ],
    [status, plan],
  );
  const table = useReactTable({
    data: customers,
    columns,
    state: { columnFilters },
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
  const filtered = status.length > 0 || plan.length > 0;
  const reset = () => {
    setStatus([]);
    setPlan([]);
  };
  const count = table.getFilteredRowModel().rows.length;
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface">
      <div className="flex flex-wrap items-center gap-2 border-border border-b p-3">
        <DataTableFacet
          title="Status"
          options={countsOf("status", statuses)}
          selected={status}
          onSelectedChange={setStatus}
        />
        <DataTableFacet
          title="Plan"
          options={countsOf("plan", plans)}
          selected={plan}
          onSelectedChange={setPlan}
        />
        {filtered ? (
          <Button variant="ghost" size="sm" onClick={reset}>
            Reset
          </Button>
        ) : null}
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
            title="No customers match these filters."
            action={
              <Button variant="outline" size="sm" onClick={reset}>
                Clear filters
              </Button>
            }
          />
        }
      />
    </div>
  );
}
