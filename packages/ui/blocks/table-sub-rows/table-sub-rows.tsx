"use client";

import {
  type ColumnDef,
  type ExpandedState,
  getCoreRowModel,
  getExpandedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useState } from "react";
import { Avatar } from "../../src/avatar";
import { DataTable, DataTableExpandAll, DataTableRowExpand } from "../../src/data-table";
import { type Workspace, workspaces } from "./data";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const columns: ColumnDef<Workspace>[] = [
  {
    accessorKey: "name",
    header: "Workspace",
    cell: ({ row }) => (
      <span className="flex items-center gap-2">
        <DataTableRowExpand row={row} label={`Show teams in ${row.original.name}`} />
        <span className={row.depth === 0 ? "font-medium" : undefined}>{row.original.name}</span>
        {row.subRows.length > 0 ? (
          <span className="text-muted-foreground text-xs">
            {row.subRows.length} {row.subRows.length === 1 ? "team" : "teams"}
          </span>
        ) : null}
      </span>
    ),
    meta: { title: "Workspace" },
  },
  {
    accessorKey: "lead",
    header: "Lead",
    cell: ({ row }) => (
      <span className="flex items-center gap-2">
        <Avatar name={row.original.lead} size="sm" />
        {row.original.lead}
      </span>
    ),
    meta: { title: "Lead" },
  },
  { accessorKey: "seats", header: "Seats", meta: { title: "Seats", numeric: true } },
  {
    accessorKey: "spend",
    header: "Monthly spend",
    cell: ({ row }) => money.format(row.original.spend),
    meta: { title: "Monthly spend", numeric: true },
  },
];

/** Organisations with their teams under them, each a step further in; teams open to squads. */
export function TableSubRows() {
  const [expanded, setExpanded] = useState<ExpandedState>({ asterlabs: true });
  const table = useReactTable({
    data: workspaces,
    columns,
    state: { expanded },
    onExpandedChange: setExpanded,
    getSubRows: (workspace) => workspace.teams,
    getRowId: (workspace) => workspace.id,
    getCoreRowModel: getCoreRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
  });
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-border border-b p-3">
        <p className="text-muted-foreground text-sm">
          {workspaces.length} organisations with their teams
        </p>
        <DataTableExpandAll table={table} />
      </div>
      <DataTable table={table} caption="Workspaces" />
    </div>
  );
}
