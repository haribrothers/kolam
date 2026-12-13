"use client";

import {
  type ColumnDef,
  getCoreRowModel,
  getExpandedRowModel,
  type Row,
  useReactTable,
} from "@tanstack/react-table";
import { DataTable, DataTableExpandAll, DataTableRowExpand, expandColumn } from ".";

interface Invoice {
  id: string;
  customer: string;
  amount: number;
  lines: { item: string; amount: number }[];
}

const invoices: Invoice[] = [
  {
    id: "INV-1042",
    customer: "Saffron Cafe",
    amount: 1240,
    lines: [
      { item: "Team plan, 10 seats", amount: 1000 },
      { item: "Extra storage", amount: 240 },
    ],
  },
  {
    id: "INV-1041",
    customer: "Nila Studios",
    amount: 860,
    lines: [{ item: "Pro plan, 4 seats", amount: 860 }],
  },
  {
    id: "INV-1040",
    customer: "Kaveri Foods",
    amount: 2105,
    lines: [
      { item: "Business plan, 20 seats", amount: 1900 },
      { item: "Priority support", amount: 205 },
    ],
  },
];

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const columns: ColumnDef<Invoice>[] = [
  expandColumn((invoice) => invoice.id),
  { accessorKey: "id", header: "Invoice", meta: { title: "Invoice" } },
  { accessorKey: "customer", header: "Customer", meta: { title: "Customer" } },
  {
    accessorKey: "amount",
    header: "Amount",
    cell: ({ getValue }) => money.format(getValue<number>()),
    meta: { title: "Amount", numeric: true },
  },
];

function Lines({ row }: { row: Row<Invoice> }) {
  return (
    <ul className="flex flex-col gap-1 px-14 py-3 text-sm">
      {row.original.lines.map((line) => (
        <li key={line.item} className="flex justify-between gap-6">
          <span className="text-muted-foreground">{line.item}</span>
          <span className="tabular-nums">{money.format(line.amount)}</span>
        </li>
      ))}
    </ul>
  );
}

interface Team {
  id: string;
  name: string;
  seats: number;
  teams?: Team[];
}

const organisations: Team[] = [
  {
    id: "lumen",
    name: "Lumen",
    seats: 64,
    teams: [
      { id: "lumen-design", name: "Design", seats: 12 },
      {
        id: "lumen-product",
        name: "Product",
        seats: 40,
        teams: [{ id: "lumen-mobile", name: "Mobile", seats: 14 }],
      },
    ],
  },
  { id: "mitti", name: "Mitti", seats: 8 },
];

const teamColumns: ColumnDef<Team>[] = [
  {
    accessorKey: "name",
    header: "Team",
    cell: ({ row }) => (
      <span className="flex items-center gap-1">
        <DataTableRowExpand row={row} label={`Show teams in ${row.original.name}`} />
        {row.original.name}
      </span>
    ),
    meta: { title: "Team" },
  },
  { accessorKey: "seats", header: "Seats", meta: { title: "Seats", numeric: true } },
];

export function DataTableExpandableRowsDemo() {
  const table = useReactTable({
    data: invoices,
    columns,
    getRowId: (invoice) => invoice.id,
    getRowCanExpand: () => true,
    getCoreRowModel: getCoreRowModel(),
  });
  const teams = useReactTable({
    data: organisations,
    columns: teamColumns,
    getRowId: (team) => team.id,
    getSubRows: (team) => team.teams,
    getCoreRowModel: getCoreRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
  });
  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <DataTable
        table={table}
        caption="Invoices"
        renderDetail={(row) => <Lines row={row} />}
        className="rounded-card border border-border"
      />
      <div className="flex flex-col gap-2">
        <DataTableExpandAll table={teams} />
        <DataTable table={teams} caption="Teams" className="rounded-card border border-border" />
      </div>
    </div>
  );
}
