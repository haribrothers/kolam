"use client";

import { type ColumnDef, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { useState } from "react";
import { Badge } from "../badge";
import { DataTable, type DataTableCellChange } from ".";

interface Plan {
  id: string;
  name: string;
  monthly: number;
  seats: number;
  status: "Live" | "Draft";
}

const startingPlans: Plan[] = [
  { id: "pro", name: "Pro", monthly: 1499, seats: 5, status: "Live" },
  { id: "team", name: "Team", monthly: 4999, seats: 20, status: "Live" },
  { id: "business", name: "Business", monthly: 12999, seats: 100, status: "Draft" },
];

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const columns: ColumnDef<Plan>[] = [
  { accessorKey: "name", header: "Plan", meta: { title: "Plan", editor: "text" } },
  {
    accessorKey: "monthly",
    header: "Monthly",
    cell: ({ getValue }) => rupees.format(getValue<number>()),
    meta: { title: "Monthly", numeric: true, editor: "number" },
  },
  {
    accessorKey: "seats",
    header: "Seats included",
    meta: { title: "Seats included", numeric: true, editor: "number" },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ getValue }) => (
      <Badge variant={getValue<string>() === "Live" ? "success" : "secondary"} size="sm">
        {getValue<string>()}
      </Badge>
    ),
    meta: {
      title: "Status",
      editor: "select",
      options: [
        { value: "Live", label: "Live" },
        { value: "Draft", label: "Draft" },
      ],
    },
  },
];

/** Applies saved changes to the rows they belong to. */
function apply(plans: Plan[], changes: DataTableCellChange<Plan>[]): Plan[] {
  return plans.map((plan) => {
    const next = { ...plan };
    for (const change of changes) {
      if (change.rowId === plan.id) Object.assign(next, { [change.columnId]: change.value });
    }
    return next;
  });
}

export function DataTableInlineEditingDemo() {
  const [plans, setPlans] = useState(startingPlans);
  const table = useReactTable({
    data: plans,
    columns,
    getRowId: (plan) => plan.id,
    getCoreRowModel: getCoreRowModel(),
  });
  return (
    <div className="w-full max-w-2xl overflow-hidden rounded-card border border-border">
      <DataTable
        table={table}
        caption="Plan prices"
        rowLabel={(plan) => plan.name}
        onCellsSave={(changes) => setPlans((current) => apply(current, changes))}
      />
    </div>
  );
}
