"use client";

import {
  type ColumnDef,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Button } from "../button";
import { Icon } from "../icon";
import { DataTable } from ".";

interface Account {
  id: string;
  name: string;
  plan: string;
  mrr: number;
  seats: number;
  country: string;
  owner: string;
  signedUp: string;
}

const accounts: Account[] = [
  {
    id: "a1",
    name: "Meera Iyer",
    plan: "Business",
    mrr: 4810,
    seats: 64,
    country: "India",
    owner: "Nikhil",
    signedUp: "12 Mar 2024",
  },
  {
    id: "a2",
    name: "Hannah Becker",
    plan: "Business",
    mrr: 3600,
    seats: 48,
    country: "Germany",
    owner: "Jonas",
    signedUp: "3 Sep 2024",
  },
  {
    id: "a3",
    name: "Aisha Khan",
    plan: "Business",
    mrr: 2400,
    seats: 32,
    country: "UAE",
    owner: "Nikhil",
    signedUp: "21 Jan 2025",
  },
  {
    id: "a4",
    name: "Arjun Shah",
    plan: "Team",
    mrr: 1920,
    seats: 24,
    country: "India",
    owner: "Sara",
    signedUp: "8 Feb 2025",
  },
];

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const columns: ColumnDef<Account>[] = [
  { accessorKey: "name", header: "Customer", meta: { title: "Customer", pin: "left" } },
  { accessorKey: "plan", header: "Plan", meta: { title: "Plan" } },
  {
    accessorKey: "mrr",
    header: "MRR",
    cell: ({ getValue }) => money.format(getValue<number>()),
    meta: { title: "MRR", numeric: true },
  },
  { accessorKey: "seats", header: "Seats", meta: { title: "Seats", numeric: true } },
  { accessorKey: "country", header: "Country", meta: { title: "Country" } },
  { accessorKey: "owner", header: "Owner", meta: { title: "Owner" } },
  { accessorKey: "signedUp", header: "Signed up", meta: { title: "Signed up" } },
  {
    id: "actions",
    enableSorting: false,
    enableHiding: false,
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <Button variant="ghost" size="icon" aria-label={`Actions for ${row.original.name}`}>
        <Icon name="more-horizontal" />
      </Button>
    ),
    meta: { pin: "right" },
  },
];

export function DataTablePinnedColumnsDemo() {
  const table = useReactTable({
    data: accounts,
    columns,
    getRowId: (account) => account.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });
  return (
    <div className="w-full max-w-xl">
      <DataTable
        table={table}
        caption="Accounts"
        columnMenu
        className="rounded-card border border-border [&_table]:min-w-200"
      />
    </div>
  );
}
