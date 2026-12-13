"use client";

import {
  type ColumnDef,
  type ExpandedState,
  type GroupingState,
  getCoreRowModel,
  getExpandedRowModel,
  getGroupedRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useState } from "react";
import { Avatar } from "../../src/avatar";
import { DataTable, DataTableExpandAll, DataTableGroupBy } from "../../src/data-table";
import { type Customer, customers } from "./data";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const columns: ColumnDef<Customer>[] = [
  {
    accessorKey: "name",
    header: "Customer",
    enableGrouping: false,
    cell: ({ row }) => (
      <span className="flex items-center gap-2">
        <Avatar name={row.original.name} size="sm" />
        {row.original.name}
      </span>
    ),
    meta: { title: "Customer" },
  },
  { accessorKey: "plan", header: "Plan", meta: { title: "Plan" } },
  { accessorKey: "status", header: "Status", meta: { title: "Status" } },
  {
    accessorKey: "seats",
    header: "Seats",
    enableGrouping: false,
    aggregationFn: "sum",
    meta: { title: "Seats", numeric: true },
  },
  {
    id: "mrr",
    accessorFn: (customer) => customer.mrr ?? 0,
    header: "MRR",
    enableGrouping: false,
    aggregationFn: "sum",
    cell: ({ row, getValue }) =>
      row.getIsGrouped() || row.original.mrr !== null ? money.format(getValue<number>()) : "—",
    meta: { title: "MRR", numeric: true },
  },
];

/** The columns rows can be grouped by. */
const groupable = ["plan", "status"];

/**
 * Customers grouped by plan, with each group's count and its seat and MRR totals. Group by
 * Status instead, or by nothing, from the Group by select.
 */
export function TableGrouping() {
  const [grouping, setGrouping] = useState<GroupingState>(["plan"]);
  const [expanded, setExpanded] = useState<ExpandedState>({ "plan:Business": true });
  const grouped = grouping[0];
  const table = useReactTable({
    data: customers,
    columns,
    state: {
      grouping,
      expanded,
      // The grouped column already names each group, so its own column is hidden.
      columnVisibility: grouped ? { [grouped]: false } : {},
    },
    onGroupingChange: (updater) => {
      setGrouping(updater);
      setExpanded({});
    },
    onExpandedChange: setExpanded,
    initialState: { sorting: [{ id: "mrr", desc: true }] },
    getRowId: (customer) => customer.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getGroupedRowModel: getGroupedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
  });
  const groups = grouped ? table.getGroupedRowModel().rows.length : 0;
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface">
      <div className="flex flex-wrap items-center gap-3 border-border border-b p-3">
        <DataTableGroupBy table={table} columns={groupable} />
        <DataTableExpandAll table={table} disabled={!grouped} />
        <p className="ms-auto text-muted-foreground text-sm">
          {grouped
            ? `${customers.length} customers in ${groups} ${groups === 1 ? "group" : "groups"}`
            : `${customers.length} customers`}
        </p>
      </div>
      <DataTable
        table={table}
        caption="Customers by plan"
        groupCountLabel={(count) => `${count} ${count === 1 ? "customer" : "customers"}`}
      />
    </div>
  );
}
