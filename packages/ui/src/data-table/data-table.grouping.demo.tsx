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
import { DataTable, DataTableExpandAll, DataTableGroupBy } from ".";

interface Order {
  id: string;
  customer: string;
  city: string;
  channel: "Online" | "In store";
  total: number;
}

const orders: Order[] = [
  { id: "o1", customer: "Ananya Rao", city: "Chennai", channel: "Online", total: 1240 },
  { id: "o2", customer: "Lucas Martin", city: "Chennai", channel: "In store", total: 860 },
  { id: "o3", customer: "Priya Nair", city: "Kochi", channel: "Online", total: 2105 },
  { id: "o4", customer: "Kenji Watanabe", city: "Kochi", channel: "Online", total: 430 },
  { id: "o5", customer: "Sofia Rossi", city: "Pune", channel: "In store", total: 1575 },
];

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const columns: ColumnDef<Order>[] = [
  { accessorKey: "customer", header: "Customer", meta: { title: "Customer" } },
  { accessorKey: "city", header: "City", meta: { title: "City" } },
  { accessorKey: "channel", header: "Channel", meta: { title: "Channel" } },
  {
    accessorKey: "total",
    header: "Total",
    aggregationFn: "sum",
    cell: ({ getValue }) => rupees.format(getValue<number>()),
    meta: { title: "Total", numeric: true },
  },
];

export function DataTableGroupingDemo() {
  const [grouping, setGrouping] = useState<GroupingState>(["city"]);
  const [expanded, setExpanded] = useState<ExpandedState>(true);
  const table = useReactTable({
    data: orders,
    columns,
    state: { grouping, expanded, columnVisibility: { [grouping[0] ?? ""]: false } },
    onGroupingChange: setGrouping,
    onExpandedChange: setExpanded,
    getRowId: (order) => order.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getGroupedRowModel: getGroupedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
  });
  return (
    <div className="flex w-full max-w-2xl flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <DataTableGroupBy table={table} columns={["city", "channel"]} />
        <DataTableExpandAll table={table} />
      </div>
      <DataTable
        table={table}
        caption="Orders"
        groupCountLabel={(count) => `${count} ${count === 1 ? "order" : "orders"}`}
        className="rounded-card border border-border"
      />
    </div>
  );
}
