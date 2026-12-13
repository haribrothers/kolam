"use client";

import { type ColumnDef, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { useState } from "react";
import { Badge } from "../../src/badge";
import { DataTable, type DataTableCellChange } from "../../src/data-table";
import { Kbd } from "../../src/kbd";
import { type PlanPrice, planPrices } from "./data";

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const columns: ColumnDef<PlanPrice>[] = [
  { accessorKey: "name", header: "Plan", meta: { title: "Plan", editor: "text" } },
  {
    accessorKey: "monthly",
    header: "Monthly",
    cell: ({ getValue }) => rupees.format(getValue<number>()),
    meta: { title: "Monthly", numeric: true, editor: "number" },
  },
  {
    accessorKey: "yearly",
    header: "Yearly",
    cell: ({ getValue }) => rupees.format(getValue<number>()),
    meta: { title: "Yearly", numeric: true, editor: "number" },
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
  {
    accessorKey: "edited",
    header: "Last edited",
    cell: ({ getValue }) => <span className="text-muted-foreground">{getValue<string>()}</span>,
    meta: { title: "Last edited" },
  },
];

/** Applies saved changes to the rows they belong to, marking each changed row as edited now. */
function apply(plans: PlanPrice[], changes: DataTableCellChange<PlanPrice>[]): PlanPrice[] {
  return plans.map((plan) => {
    const next = { ...plan };
    for (const change of changes) {
      if (change.rowId === plan.id) {
        Object.assign(next, { [change.columnId]: change.value, edited: "You, just now" });
      }
    }
    return next;
  });
}

/**
 * Plan prices you change in place: double-click or press Enter on a cell, then Enter to keep
 * the value, Esc to drop it or Tab to move on. Changes wait in a save bar until you save them.
 */
export function TableInlineEditing() {
  const [plans, setPlans] = useState(planPrices);
  const [notice, setNotice] = useState("");
  const table = useReactTable({
    data: plans,
    columns,
    getRowId: (plan) => plan.id,
    getCoreRowModel: getCoreRowModel(),
  });
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-border border-b p-3 text-muted-foreground text-sm">
        <span className="inline-flex items-center gap-1.5">
          <Kbd keys={["Enter"]} /> edit or keep
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Kbd keys={["Esc"]} /> cancel
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Kbd keys={["Tab"]} /> next cell
        </span>
        <span role="status" className="ms-auto">
          {notice}
        </span>
      </div>
      <DataTable
        table={table}
        caption="Plan prices"
        rowLabel={(plan) => plan.name}
        onCellsSave={(changes) => {
          setPlans((current) => apply(current, changes));
          setNotice(changes.length === 1 ? "Saved 1 change" : `Saved ${changes.length} changes`);
        }}
      />
    </div>
  );
}
