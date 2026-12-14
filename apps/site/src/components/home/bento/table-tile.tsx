"use client";

import { Avatar } from "@internal/ui/components/avatar";
import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { Checkbox } from "@internal/ui/components/checkbox";
import { DataTable } from "@internal/ui/components/data-table";
import { Icon } from "@internal/ui/components/icon";
import { Input } from "@internal/ui/components/input";
import { NumberTicker } from "@internal/ui/components/number-ticker";
import {
  type ColumnDef,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useLayoutEffect, useMemo, useRef } from "react";
import type { BentoTile } from "../content";
import { type Beat, durationToken, Pointer, useLoop } from "../motion";
import { Tile } from "./tile";
import { Window } from "./window";

interface Customer {
  id: string;
  name: string;
  status: "Active" | "Past due" | "Trial";
  plan: string;
  mrr: number;
  /** How recently they were active, as a share of the bar. */
  active: number;
}

export const customers: readonly Customer[] = [
  { id: "ananya", name: "Ananya Rao", status: "Active", plan: "Team", mrr: 1240, active: 0.62 },
  { id: "arjun", name: "Arjun Shah", status: "Past due", plan: "Team", mrr: 620, active: 0.48 },
  { id: "meera", name: "Meera Iyer", status: "Active", plan: "Business", mrr: 4810, active: 0.7 },
  { id: "priya", name: "Priya Nair", status: "Active", plan: "Business", mrr: 3150, active: 0.74 },
  { id: "ravi", name: "Ravi Kumar", status: "Trial", plan: "Pro", mrr: 0, active: 0.3 },
];

interface TableState {
  sorted: boolean;
  picked: string[];
}

/**
 * The table's task: MRR sorts the rows and they glide to their places, two top customers are
 * ticked and the bar turns into "2 selected"; Clear lets them go and MRR returns the first order.
 */
export const tableScript = {
  initial: { sorted: false, picked: [] as string[] },
  finished: { sorted: true, picked: ["meera", "priya"] },
  length: 12_000,
  beats: [
    { at: 0, point: "rest" },
    { at: 900, point: "mrr" },
    { at: 1500, press: true, set: { sorted: true } },
    { at: 2600, point: "pick-meera" },
    { at: 3200, press: true, set: { picked: ["meera"] } },
    { at: 3700, point: "pick-priya" },
    { at: 4300, press: true, set: { picked: ["meera", "priya"] } },
    { at: 5000, point: "export" },
    { at: 7600, point: "clear" },
    { at: 8200, press: true, set: { picked: [] } },
    { at: 8900, point: "mrr" },
    { at: 9500, press: true, set: { sorted: false } },
    { at: 10_200, point: "rest" },
  ] satisfies Beat<TableState>[],
};

const tones = { Active: "success", "Past due": "warning", Trial: "secondary" } as const;
const money = (value: number) => (value ? `$${value.toLocaleString("en-US")}` : "—");

const columns: ColumnDef<Customer>[] = [
  {
    id: "select",
    enableSorting: false,
    header: ({ table }) => (
      <Checkbox
        aria-label="Select all rows"
        checked={
          table.getIsAllRowsSelected()
            ? true
            : table.getIsSomeRowsSelected()
              ? "indeterminate"
              : false
        }
      />
    ),
    cell: ({ row }) => (
      <span data-target={`pick-${row.original.id}`} className="inline-flex">
        <Checkbox aria-label={`Select ${row.original.name}`} checked={row.getIsSelected()} />
      </span>
    ),
  },
  {
    id: "customer",
    accessorKey: "name",
    enableSorting: false,
    header: "Customer",
    cell: ({ row }) => (
      <span data-row-key={row.original.id} className="flex items-center gap-2.5">
        <Avatar name={row.original.name} size="sm" />
        <span className="whitespace-nowrap font-medium text-foreground">{row.original.name}</span>
      </span>
    ),
  },
  {
    id: "status",
    accessorKey: "status",
    enableSorting: false,
    header: "Status",
    cell: ({ row }) => (
      <Badge variant={tones[row.original.status]} dot size="sm" className="whitespace-nowrap">
        {row.original.status}
      </Badge>
    ),
  },
  { id: "plan", accessorKey: "plan", enableSorting: false, header: "Plan" },
  {
    id: "mrr",
    accessorKey: "mrr",
    sortDescFirst: true,
    meta: { numeric: true, title: "MRR" },
    header: () => <span data-target="mrr">MRR</span>,
    cell: ({ row }) => (
      <span className="font-mono text-foreground text-xs">{money(row.original.mrr)}</span>
    ),
  },
  {
    id: "last",
    enableSorting: false,
    header: "Last active",
    cell: ({ row }) => (
      <span className="block h-1.5 w-28 rounded-full bg-muted">
        <span
          className="block h-full rounded-full bg-border"
          style={{ width: `${row.original.active * 100}%` }}
        />
      </span>
    ),
  },
];

/** The bar over the table: the filter and two facets, or the selection and its actions. */
function TableBar({ picked }: { picked: number }) {
  return (
    <div className="flex h-13 items-center border-border border-b px-4">
      {picked > 0 ? (
        <div
          data-slot="table-selection"
          className="-mx-2 flex h-9 items-center gap-6 rounded-control bg-primary ps-3 pe-2 text-primary-foreground"
        >
          <span className="whitespace-nowrap font-medium text-[0.8125rem]">
            <NumberTicker value={picked} /> selected
          </span>
          <span className="flex gap-1.5">
            <Button size="sm" variant="outline" data-target="export">
              Export
            </Button>
            <Button
              size="sm"
              variant="ghost"
              data-target="clear"
              className="text-primary-foreground hover:bg-transparent"
            >
              Clear
            </Button>
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <Input
            size="sm"
            readOnly
            aria-label="Filter customers"
            placeholder="Filter customers"
            start={<Icon name="search" size="sm" />}
            className="w-50 @max-[37.5rem]:w-44"
          />
          {["Status", "Plan"].map((facet) => (
            <Button
              key={facet}
              size="sm"
              variant="outline"
              startIcon={<Icon name="plus" size="sm" />}
              className="border-dashed @max-[37.5rem]:hidden"
            >
              {facet}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * The data table tile: the real Data table on TanStack Table, in a window cropped by the tile's
 * edges. At the column width it drops Status, Plan and Last active.
 */
export function TableTile({ tile }: { tile: BentoTile }) {
  const picture = useRef<HTMLDivElement>(null);
  const frame = useLoop(picture, tableScript);
  const { sorted, picked } = frame.state;
  const rowSelection = useMemo(() => Object.fromEntries(picked.map((id) => [id, true])), [picked]);
  // A sorting value that keeps its identity between renders: a new array each time would make
  // the table rebuild its sorted rows and reset its page on every render, which renders again.
  const sorting = useMemo(() => (sorted ? [{ id: "mrr", desc: true }] : []), [sorted]);
  const table = useReactTable({
    data: customers as Customer[],
    columns,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    state: { sorting, rowSelection },
    enableRowSelection: true,
    // The tile shows one page, so there is no page to reset when the order changes.
    autoResetPageIndex: false,
  });

  // Rows glide from where they were to their new places when the order changes.
  const tops = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    void sorted;
    const box = picture.current;
    if (!box) return;
    const slow = durationToken("--duration-slow", 320) * 1.6;
    for (const key of box.querySelectorAll<HTMLElement>("[data-row-key]")) {
      const row = key.closest("tr");
      const id = key.dataset.rowKey;
      if (!row || !id) continue;
      const top = row.offsetTop;
      const was = tops.current.get(id);
      if (frame.playing && was !== undefined && was !== top) {
        row.animate([{ transform: `translateY(${was - top}px)` }, { transform: "none" }], {
          duration: slow,
          easing: getComputedStyle(row).getPropertyValue("--ease-enter").trim() || "ease-out",
        });
      }
      tops.current.set(id, top);
    }
  }, [sorted, frame.playing]);

  return (
    <Tile
      tile={tile}
      pictureRef={picture}
      playing={frame.playing}
      className="md:col-span-2 xl:col-span-8"
      pictureClassName="max-md:h-[21.5rem]"
    >
      <Window
        title="Customers"
        centred
        data-slot="table-window"
        className="absolute start-6 top-8 h-[27.5rem] w-[57.5rem] @max-[37.5rem]:w-[32.5rem]"
      >
        <TableBar picked={picked.length} />
        <DataTable table={table} caption="Customers" className="[&_td]:h-12 [&_th]:h-10" />
      </Window>
      <span data-target="rest" className="absolute end-14 bottom-10 size-px" />
      <Pointer scope={picture} frame={frame} />
    </Tile>
  );
}
