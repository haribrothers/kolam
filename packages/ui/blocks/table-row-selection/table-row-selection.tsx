"use client";

import {
  type ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type RowSelectionState,
  useReactTable,
} from "@tanstack/react-table";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../../src/alert-dialog";
import { Avatar } from "../../src/avatar";
import { Button } from "../../src/button";
import { DataTable, selectColumn } from "../../src/data-table";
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

const columns: ColumnDef<Customer>[] = [
  selectColumn((customer) => customer.name),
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
  {
    accessorKey: "mrr",
    header: "MRR",
    sortingFn: (a, b) => (a.original.mrr ?? 0) - (b.original.mrr ?? 0),
    cell: ({ row }) => (row.original.mrr === null ? "—" : money.format(row.original.mrr)),
    meta: { title: "MRR", numeric: true },
  },
];

const customerCount = (count: number) => `${count} ${count === 1 ? "customer" : "customers"}`;

/** Tick rows to act on them together; selection is kept by row id across sorting and pages. */
export function TableRowSelection() {
  const [data, setData] = useState(sample);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({
    cus_arjun: true,
    cus_ravi: true,
  });
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState("");
  const table = useReactTable({
    data,
    columns,
    state: { rowSelection },
    onRowSelectionChange: setRowSelection,
    initialState: {
      sorting: [{ id: "mrr", desc: true }],
      pagination: { pageIndex: 0, pageSize: 6 },
    },
    autoResetPageIndex: false,
    getRowId: (customer) => customer.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });
  const selected = Object.keys(rowSelection).filter((id) => rowSelection[id]);

  const remove = () => {
    setData((rows) => rows.filter((row) => !rowSelection[row.id]));
    setRowSelection({});
    setNotice(`Deleted ${customerCount(selected.length)}.`);
  };
  const exportRows = () => setNotice(`Exported ${customerCount(selected.length)}.`);

  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface">
      {selected.length > 0 ? (
        <div
          data-slot="selection-bar"
          className="flex flex-wrap items-center justify-between gap-3 bg-foreground px-3 py-2 text-background"
        >
          <p className="font-medium text-sm">{`${customerCount(selected.length)} selected`}</p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={exportRows}
              className="border-background/30 bg-transparent text-background hover:bg-background/10"
            >
              Export
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setConfirming(true)}>
              Delete
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setRowSelection({})}
              className="text-background hover:bg-background/10 hover:text-background"
            >
              Clear
            </Button>
          </div>
        </div>
      ) : null}
      <DataTable table={table} caption="Customers" skeletonRows={6} />
      <footer className="flex flex-wrap items-center justify-between gap-3 border-border border-t px-3 py-2 text-sm">
        <p className="text-muted-foreground">{`${selected.length} of ${data.length} rows selected`}</p>
        <p aria-live="polite" className="text-muted-foreground">
          {notice}
        </p>
      </footer>
      <AlertDialog destructive open={confirming} onOpenChange={setConfirming} onConfirm={remove}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{`Delete ${customerCount(selected.length)}?`}</AlertDialogTitle>
            <AlertDialogDescription>
              They’re removed from this table. This sample data isn’t saved anywhere.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel />
            <AlertDialogAction>Delete customers</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
