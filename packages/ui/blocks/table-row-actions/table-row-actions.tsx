"use client";

import {
  type ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { Avatar } from "../../src/avatar";
import { Button } from "../../src/button";
import { DataTable } from "../../src/data-table";
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from "../../src/dropdown-menu";
import { Icon } from "../../src/icon";
import { type Customer, type CustomerStatus, customers as sample } from "./data";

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

/** Menu items run on click under Base UI and on select under Radix. */
const choose = (action: () => void) => ({ onClick: action, onSelect: action });

interface RowActionsProps {
  customer: Customer;
  onNotice: (text: string) => void;
  onDelete: (id: string) => void;
}

/** The "⋯" menu of one row: Copy email, Edit and, after a separator, Delete. */
function RowActions({ customer, onNotice, onDelete }: RowActionsProps) {
  return (
    <DropdownMenu
      align="end"
      trigger={
        <Button variant="ghost" size="icon" aria-label={`Actions for ${customer.name}`}>
          <Icon name="more-horizontal" />
        </Button>
      }
    >
      <DropdownMenuItem
        icon={<Icon name="copy" />}
        {...choose(() => {
          void navigator.clipboard?.writeText(customer.email).catch(() => {});
          onNotice("Email copied.");
        })}
      >
        Copy email
      </DropdownMenuItem>
      <DropdownMenuItem
        icon={<Icon name="pencil" />}
        {...choose(() => onNotice(`Editing ${customer.name}.`))}
      >
        Edit
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem
        variant="destructive"
        icon={<Icon name="trash" />}
        {...choose(() => onDelete(customer.id))}
      >
        Delete
      </DropdownMenuItem>
    </DropdownMenu>
  );
}

/** A "⋯" menu on every row with the actions for that one record. */
export function TableRowActions() {
  const [data, setData] = useState(sample);
  const [notice, setNotice] = useState("");
  const columns = useMemo<ColumnDef<Customer>[]>(
    () => [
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
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => (
          <RowActions
            customer={row.original}
            onNotice={setNotice}
            onDelete={(id) => {
              setData((rows) => rows.filter((customer) => customer.id !== id));
              setNotice(`Deleted ${row.original.name}.`);
            }}
          />
        ),
      },
    ],
    [],
  );
  const table = useReactTable({
    data,
    columns,
    initialState: {
      sorting: [{ id: "mrr", desc: true }],
      pagination: { pageIndex: 0, pageSize: 5 },
    },
    autoResetPageIndex: false,
    getRowId: (customer) => customer.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface">
      <DataTable table={table} caption="Customers" skeletonRows={5} />
      <p
        aria-live="polite"
        className="min-h-10 border-border border-t px-3 py-2 text-muted-foreground text-sm"
      >
        {notice}
      </p>
    </div>
  );
}
