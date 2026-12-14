"use client";

import {
  type ColumnDef,
  type ExpandedState,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useState } from "react";
import { Avatar } from "../../src/avatar";
import { Badge } from "../../src/badge";
import { DataTable, expandColumn } from "../../src/data-table";
import { Progress } from "../../src/progress";
import { type Customer, type CustomerStatus, customers, detailFor } from "./data";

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
  expandColumn((customer) => customer.name),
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
  { accessorKey: "seats", header: "Seats", meta: { title: "Seats", numeric: true } },
];

/** The panel under an open row: recent invoices, contacts and usage this month. */
function CustomerDetail({ customer }: { customer: Customer }) {
  const detail = detailFor(customer);
  const heading = "mb-2 font-medium text-muted-foreground text-xs uppercase tracking-wide";
  return (
    <div className="grid gap-6 px-4 py-4 sm:ps-14 md:grid-cols-3">
      <section>
        <h3 className={heading}>Recent invoices</h3>
        {detail.invoices.length === 0 ? (
          <p className="text-muted-foreground text-sm">No invoices yet.</p>
        ) : (
          <ul className="flex flex-col gap-1.5 text-sm">
            {detail.invoices.map((invoice) => (
              <li key={invoice.number} className="flex items-center gap-3">
                <span className="font-mono text-xs">{invoice.number}</span>
                <span className="text-muted-foreground">{invoice.date}</span>
                <span className="ms-auto tabular-nums">{money.format(invoice.amount)}</span>
                <Badge variant={invoice.status === "Paid" ? "success" : "warning"} size="sm">
                  {invoice.status}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h3 className={heading}>Contacts</h3>
        <ul className="flex flex-col gap-2 text-sm">
          {detail.contacts.map((contact) => (
            <li key={contact.name} className="flex items-center gap-2">
              <Avatar name={contact.name} size="sm" />
              {contact.name}
              <span className="ms-auto text-muted-foreground">{contact.role}</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3 className={heading}>Usage this month</h3>
        <ul className="flex flex-col gap-3 text-sm">
          {detail.usage.map((usage) => (
            <li key={usage.label} className="flex flex-col gap-1.5">
              <span className="flex justify-between gap-3">
                {usage.label}
                <span className="font-mono text-xs">{usage.reads}</span>
              </span>
              <Progress
                size="sm"
                value={Math.round((usage.used / usage.limit) * 100)}
                aria-label={`${usage.label}: ${usage.reads}`}
              />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Open a row to show a detail panel under it; only the open row renders its panel. */
export function TableExpandableRows() {
  const [expanded, setExpanded] = useState<ExpandedState>({ cus_meera: true });
  const table = useReactTable({
    data: customers,
    columns,
    state: { expanded },
    onExpandedChange: setExpanded,
    getRowCanExpand: () => true,
    initialState: {
      sorting: [{ id: "mrr", desc: true }],
      pagination: { pageIndex: 0, pageSize: 5 },
    },
    getRowId: (customer) => customer.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface">
      <DataTable
        table={table}
        caption="Customers"
        skeletonRows={5}
        renderDetail={(row) => <CustomerDetail customer={row.original} />}
      />
    </div>
  );
}
