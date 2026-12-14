"use client";

import {
  type ColumnDef,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import type { ReactNode } from "react";
import { DataTable, DataTableFacet, type DataTableProps, selectColumn } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

interface Invoice {
  id: string;
  customer: string;
  amount: number;
}

const invoices: Invoice[] = [
  { id: "INV-1042", customer: "Saffron Cafe", amount: 1240 },
  { id: "INV-1041", customer: "Nila Studios", amount: 860 },
  { id: "INV-1040", customer: "Indigo Prints", amount: 2105 },
];

const columns: ColumnDef<Invoice>[] = [
  selectColumn((invoice) => invoice.id),
  { accessorKey: "id", header: "Invoice" },
  { accessorKey: "customer", header: "Customer" },
  {
    accessorKey: "amount",
    header: "Amount",
    cell: ({ getValue }) => `$${getValue<number>().toLocaleString("en-US")}`,
    meta: { numeric: true },
  },
];

function Invoices({
  data = invoices,
  selected = {},
  ...props
}: Omit<DataTableProps<Invoice>, "table" | "caption"> & {
  data?: Invoice[];
  selected?: Record<string, boolean>;
}) {
  const table = useReactTable({
    data,
    columns,
    initialState: { sorting: [{ id: "amount", desc: true }], rowSelection: selected },
    getRowId: (invoice) => invoice.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });
  return (
    <DataTable
      table={table}
      caption="Invoices"
      skeletonRows={3}
      className="rounded-card border border-border"
      {...props}
    />
  );
}

const facetOptions = [
  { value: "paid", label: "Paid", count: 12 },
  { value: "due", label: "Due", count: 4 },
  { value: "overdue", label: "Overdue", count: 0 },
];

export function DataTableStates() {
  return (
    <div className="grid w-full max-w-3xl gap-4">
      <Panel label="Sorted by amount, one row selected">
        <Invoices selected={{ "INV-1041": true }} />
      </Panel>
      <Panel label="Facet chips: empty and picked">
        <div className="flex flex-wrap gap-2">
          <DataTableFacet
            title="Status"
            options={facetOptions}
            selected={[]}
            onSelectedChange={() => {}}
          />
          <DataTableFacet
            title="Status"
            options={facetOptions}
            selected={["paid", "due"]}
            onSelectedChange={() => {}}
          />
        </div>
      </Panel>
      <Panel label="Loading">
        <Invoices status="loading" />
      </Panel>
      <Panel label="Error">
        <Invoices
          status="error"
          error={<p className="text-center text-muted-foreground">Couldn’t load invoices.</p>}
        />
      </Panel>
      <Panel label="Empty">
        <Invoices
          data={[]}
          empty={<p className="text-center text-muted-foreground">No invoices yet.</p>}
        />
      </Panel>
    </div>
  );
}
