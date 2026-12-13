"use client";

import {
  type ColumnDef,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useEffect, useState } from "react";
import { Avatar } from "../../src/avatar";
import { DataTable } from "../../src/data-table";
import { SegmentedControl } from "../../src/segmented-control";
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

const seatCount = (seats: number) => (seats === 1 ? "1 seat" : `${seats} seats`);

const columns: ColumnDef<Customer>[] = [
  {
    accessorKey: "name",
    header: "Customer",
    cell: ({ row }) => (
      <span className="flex items-center gap-2 whitespace-nowrap">
        <Avatar name={row.original.name} size="sm" />
        {row.original.name}
      </span>
    ),
    meta: { title: "Customer" },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <span className="inline-flex items-center gap-2 whitespace-nowrap">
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
  { accessorKey: "lastActive", header: "Last active", meta: { title: "Last active" } },
];

type Layout = "cards" | "table";

/**
 * Cards below 640 px and a table above, until the person picks a layout; their pick then
 * stays whatever the width.
 */
function useLayout() {
  const [picked, setPicked] = useState<Layout | null>(null);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 639px)");
    const update = () => setNarrow(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const layout: Layout = picked ?? (narrow ? "cards" : "table");
  return [layout, setPicked] as const;
}

/** Customers as cards on phones, with a switch back to the table at any width. */
export function TableCardsOnPhones() {
  const [layout, setLayout] = useLayout();
  const table = useReactTable({
    data: customers,
    columns,
    initialState: { sorting: [{ id: "mrr", desc: true }] },
    getRowId: (customer) => customer.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });
  const rows = table.getRowModel().rows;
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface">
      <div className="flex flex-wrap items-center gap-3 border-border border-b p-3">
        <p className="text-muted-foreground text-sm">{rows.length} customers, by MRR</p>
        <SegmentedControl
          aria-label="Layout"
          size="sm"
          className="ms-auto"
          options={[
            { value: "cards", label: "Cards" },
            { value: "table", label: "Table" },
          ]}
          value={layout}
          onValueChange={(value) => setLayout(value === "table" ? "table" : "cards")}
        />
      </div>
      {layout === "cards" ? (
        <ul aria-label="Customers" className="flex flex-col gap-2 bg-muted p-2">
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
                      {customer.mrr === null ? "—" : money.format(customer.mrr)}
                    </span>
                  </div>
                  <p className="flex flex-wrap items-center gap-1.5 text-muted-foreground text-xs">
                    <span
                      aria-hidden="true"
                      className={`size-1.5 rounded-full ${statusDot[customer.status]}`}
                    />
                    <span className="text-foreground">{customer.status}</span>
                    <span>{`· ${customer.plan} · ${seatCount(customer.seats)}`}</span>
                    <span className="ms-auto">{customer.lastActive}</span>
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <DataTable table={table} caption="Customers" className="max-h-96" />
      )}
    </div>
  );
}
