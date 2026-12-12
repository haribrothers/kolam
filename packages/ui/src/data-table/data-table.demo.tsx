"use client";

import {
  type ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { useMemo, useState } from "react";
import {
  DataTable,
  DataTableFacet,
  type DataTableProps,
  DataTableViewOptions,
  selectColumn,
} from ".";

interface Invoice {
  id: string;
  customer: string;
  status: "Paid" | "Due" | "Overdue";
  amount: number;
}

const invoices: Invoice[] = [
  { id: "INV-1042", customer: "Saffron Cafe", status: "Paid", amount: 1240 },
  { id: "INV-1041", customer: "Nila Studios", status: "Due", amount: 860 },
  { id: "INV-1040", customer: "Indigo Prints", status: "Overdue", amount: 2105 },
  { id: "INV-1039", customer: "Mango Labs", status: "Paid", amount: 430 },
  { id: "INV-1038", customer: "Kaveri Foods", status: "Due", amount: 1575 },
];

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const columns: ColumnDef<Invoice>[] = [
  selectColumn((invoice) => invoice.id),
  { accessorKey: "id", header: "Invoice", enableHiding: false, meta: { title: "Invoice" } },
  { accessorKey: "customer", header: "Customer", meta: { title: "Customer" } },
  {
    accessorKey: "status",
    header: "Status",
    enableSorting: false,
    filterFn: "arrIncludesSome",
    meta: { title: "Status" },
  },
  {
    accessorKey: "amount",
    header: "Amount",
    cell: ({ getValue }) => money.format(getValue<number>()),
    meta: { title: "Amount", numeric: true },
  },
];

export function DataTableDemo(preview: Partial<DataTableProps<Invoice>>) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "amount", desc: true }]);
  const [status, setStatus] = useState<string[]>([]);
  const columnFilters = useMemo(
    () => (status.length > 0 ? [{ id: "status", value: status }] : []),
    [status],
  );
  const table = useReactTable({
    data: invoices,
    columns,
    state: { sorting, columnFilters },
    onSortingChange: setSorting,
    enableSortingRemoval: false,
    getRowId: (invoice) => invoice.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });
  const options = ["Paid", "Due", "Overdue"].map((value) => ({
    value,
    label: value,
    count: invoices.filter((invoice) => invoice.status === value).length,
  }));
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <DataTableFacet
          title="Status"
          options={options}
          selected={status}
          onSelectedChange={setStatus}
        />
        <DataTableViewOptions table={table} />
      </div>
      <DataTable
        table={table}
        caption="Invoices"
        empty={<p className="text-center text-muted-foreground">No invoices match.</p>}
        className="rounded-card border border-border"
        {...preview}
      />
    </div>
  );
}
