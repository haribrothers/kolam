import { primitiveNames } from "@internal/testing/primitives";
import {
  type ColumnDef,
  type ColumnPinningState,
  type ExpandedState,
  type GroupingState,
  getCoreRowModel,
  getExpandedRowModel,
  getGroupedRowModel,
  getSortedRowModel,
  type Row,
  useReactTable,
} from "@tanstack/react-table";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ReactNode, useMemo, useState } from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import {
  DataTable,
  type DataTableCellChange,
  DataTableExpandAll,
  DataTableGroupBy,
  DataTableRowExpand,
  expandColumn,
} from ".";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

interface Account {
  id: string;
  name: string;
  plan: "Team" | "Business";
  mrr: number;
  seats: number;
  country: string;
  status: "Live" | "Draft";
  teams?: Account[];
}

const accounts: Account[] = [
  {
    id: "meera",
    name: "Meera Iyer",
    plan: "Business",
    mrr: 4810,
    seats: 64,
    country: "India",
    status: "Live",
    teams: [
      {
        id: "meera-design",
        name: "Design",
        plan: "Business",
        mrr: 0,
        seats: 12,
        country: "India",
        status: "Live",
      },
    ],
  },
  {
    id: "hannah",
    name: "Hannah Becker",
    plan: "Business",
    mrr: 3600,
    seats: 48,
    country: "Germany",
    status: "Live",
  },
  {
    id: "arjun",
    name: "Arjun Shah",
    plan: "Team",
    mrr: 1920,
    seats: 24,
    country: "India",
    status: "Draft",
  },
];

const columns: ColumnDef<Account>[] = [
  {
    accessorKey: "name",
    header: "Customer",
    enableHiding: false,
    meta: { title: "Customer", editor: "text" },
  },
  { accessorKey: "plan", header: "Plan", meta: { title: "Plan" } },
  {
    accessorKey: "mrr",
    header: "MRR",
    aggregationFn: "sum",
    meta: { title: "MRR", numeric: true, editor: "number" },
  },
  {
    accessorKey: "seats",
    header: "Seats",
    aggregationFn: "sum",
    meta: { title: "Seats", numeric: true },
  },
  { accessorKey: "country", header: "Country", meta: { title: "Country" } },
  {
    accessorKey: "status",
    header: "Status",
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

function Accounts({
  pinning,
  metaPin = false,
  detail = false,
  subRows = false,
  grouping: initialGrouping = [],
  onCellsSave,
}: {
  pinning?: ColumnPinningState;
  metaPin?: boolean;
  detail?: boolean;
  subRows?: boolean;
  grouping?: GroupingState;
  onCellsSave?: (changes: DataTableCellChange<Account>[]) => void;
}) {
  const [grouping, setGrouping] = useState<GroupingState>(initialGrouping);
  const [expanded, setExpanded] = useState<ExpandedState>({});
  const [columnPinning, setColumnPinning] = useState<ColumnPinningState>(pinning ?? {});
  // The columns stay the same between renders, so TanStack keeps the open rows.
  const defs = useMemo<ColumnDef<Account>[]>(
    () => [
      ...(detail ? [expandColumn<Account>((account) => account.name)] : []),
      ...columns.map((column) =>
        metaPin && (column as { accessorKey?: string }).accessorKey === "name"
          ? { ...column, meta: { ...column.meta, pin: "left" as const } }
          : subRows && (column as { accessorKey?: string }).accessorKey === "name"
            ? {
                ...column,
                cell: ({ row }: { row: Row<Account> }) => (
                  <span>
                    <DataTableRowExpand row={row} label={`Show teams under ${row.original.name}`} />
                    {row.original.name}
                  </span>
                ),
              }
            : column,
      ),
    ],
    [detail, metaPin, subRows],
  );
  const table = useReactTable({
    data: accounts,
    columns: defs,
    state: { grouping, expanded, columnPinning },
    onGroupingChange: setGrouping,
    onExpandedChange: setExpanded,
    onColumnPinningChange: setColumnPinning,
    getRowId: (account) => account.id,
    getSubRows: subRows ? (account) => account.teams : undefined,
    getRowCanExpand: detail ? () => true : undefined,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getGroupedRowModel: getGroupedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
  });
  return (
    <>
      <DataTableExpandAll table={table} />
      <DataTableGroupBy table={table} columns={["plan", "country"]} />
      <DataTable
        table={table}
        caption="Accounts"
        columnMenu
        renderDetail={detail ? (row) => <p>Invoices for {row.original.name}</p> : undefined}
        groupCountLabel={(count) => `${count} ${count === 1 ? "customer" : "customers"}`}
        rowLabel={(account) => account.name}
        onCellsSave={onCellsSave}
      />
    </>
  );
}

const header = (name: string) => screen.getByRole("columnheader", { name: new RegExp(`^${name}`) });

describe.each(primitiveNames)(
  "US-DATA-27 pinned columns, detail panels and sub-rows (%s)",
  (primitive) => {
    const renderIn = (ui: ReactNode) =>
      render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

    it("keeps the columns columnPinning names on their sides while the rest scroll", async () => {
      renderIn(<Accounts pinning={{ left: ["name"], right: ["status"] }} />);
      await waitFor(() => expect(header("Customer").style.position).toBe("sticky"));
      expect(header("Customer").style.insetInlineStart).toBe("0px");
      expect(header("Status").style.position).toBe("sticky");
      expect(header("Status").style.insetInlineEnd).toBe("0px");
      // The left pinned column comes first, the right one last.
      const headings = screen.getAllByRole("columnheader").map((cell) => cell.dataset.columnId);
      expect(headings[0]).toBe("name");
      expect(headings.at(-1)).toBe("status");
      // Columns in the middle don't stick sideways.
      expect(header("Country").style.insetInlineStart).toBe("auto");
      expect(header("Customer")).toHaveAttribute("data-pin-edge", "start");
      expect(header("Status")).toHaveAttribute("data-pin-edge", "end");
    });

    it("adds a column to the sort on Shift-click and replaces the sort on a plain click", async () => {
      const user = userEvent.setup();
      renderIn(<Accounts />);
      // The sort button comes before the column menu button.
      const sortBy = (name: string) =>
        within(header(name)).getAllByRole("button")[0] as HTMLElement;
      await user.click(sortBy("Plan"));
      await user.keyboard("{Shift>}");
      await user.click(sortBy("MRR"));
      await user.keyboard("{/Shift}");
      expect(header("Plan")).toHaveAttribute("aria-sort", "ascending");
      expect(header("MRR")).not.toHaveAttribute("aria-sort", "none");
      await user.click(sortBy("Seats"));
      expect(header("Plan")).toHaveAttribute("aria-sort", "none");
      expect(header("MRR")).toHaveAttribute("aria-sort", "none");
    });

    it("pins a column whose meta.pin asks for it", async () => {
      renderIn(<Accounts metaPin />);
      await waitFor(() => expect(header("Customer").style.position).toBe("sticky"));
    });

    it("pins, unpins and hides a column from its heading's menu, and keeps the pin through a sort", async () => {
      const user = userEvent.setup();
      renderIn(<Accounts />);
      await user.click(screen.getByRole("button", { name: "Country column menu" }));
      const menu = await screen.findByRole("menu");
      expect(
        within(menu)
          .getAllByRole("menuitem")
          .map((item) => item.textContent),
      ).toEqual([
        "Sort ascending",
        "Sort descending",
        "Pin to left",
        "Pin to right",
        "Hide column",
      ]);
      await user.click(within(menu).getByRole("menuitem", { name: "Pin to left" }));
      await waitFor(() => expect(header("Country").style.position).toBe("sticky"));
      await user.click(within(header("MRR")).getByRole("button", { name: "MRR" }));
      expect(header("Country").style.position).toBe("sticky");
      await user.click(screen.getByRole("button", { name: "Country column menu" }));
      const again = await screen.findByRole("menu");
      expect(
        within(again)
          .getAllByRole("menuitem")
          .map((item) => item.textContent),
      ).toEqual(["Sort ascending", "Sort descending", "Unpin", "Pin to right", "Hide column"]);
      await user.click(within(again).getByRole("menuitem", { name: "Hide column" }));
      await waitFor(() =>
        expect(screen.queryByRole("columnheader", { name: /^Country/ })).not.toBeInTheDocument(),
      );
    });

    it("opens a detail panel under a row from its expand button, and closes it again", async () => {
      const user = userEvent.setup();
      renderIn(<Accounts detail />);
      const button = screen.getByRole("button", { name: "Show details for Hannah Becker" });
      expect(button).toHaveAttribute("aria-expanded", "false");
      await user.click(button);
      expect(button).toHaveAttribute("aria-expanded", "true");
      const panel = screen.getByText("Invoices for Hannah Becker");
      const cell = panel.closest("td");
      expect(cell).toHaveAttribute("colspan", String(columns.length + 1));
      await user.click(button);
      expect(screen.queryByText("Invoices for Hannah Becker")).not.toBeInTheDocument();
    });

    it("toggles with Enter or Space on the button, and opens with Right and closes with Left in the row", async () => {
      const user = userEvent.setup();
      renderIn(<Accounts detail />);
      const button = screen.getByRole("button", { name: "Show details for Arjun Shah" });
      button.focus();
      await user.keyboard("{Enter}");
      expect(button).toHaveAttribute("aria-expanded", "true");
      await user.keyboard(" ");
      expect(button).toHaveAttribute("aria-expanded", "false");
      await user.keyboard("{ArrowRight}");
      expect(button).toHaveAttribute("aria-expanded", "true");
      await user.keyboard("{ArrowLeft}");
      expect(button).toHaveAttribute("aria-expanded", "false");
    });

    it("shows sub-rows indented under their parent, and Expand all and Collapse all act on every row", async () => {
      const user = userEvent.setup();
      renderIn(<Accounts subRows />);
      expect(screen.queryByText("Design")).not.toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Show teams under Meera Iyer" }));
      const child = screen.getByText("Design").closest("tr");
      expect(child).toHaveAttribute("data-depth", "1");
      expect(within(child as HTMLElement).getAllByRole("cell")[0]?.style.paddingInlineStart).toBe(
        "calc(2.25rem)",
      );
      await user.click(screen.getByRole("button", { name: "Collapse all" }));
      expect(screen.queryByText("Design")).not.toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Expand all" }));
      expect(screen.getByText("Design")).toBeInTheDocument();
    });

    it("has no axe violations with pinned columns and an open panel", async () => {
      const user = userEvent.setup();
      const { container } = renderIn(<Accounts detail pinning={{ left: ["name"] }} />);
      await user.click(screen.getByRole("button", { name: "Show details for Meera Iyer" }));
      expect((await axe(container)).violations).toEqual([]);
    });
  },
);

describe.each(primitiveNames)("US-DATA-28 grouping and cell editing (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  it("keys editable cells with text that server rendering keeps, so focus can find them again", () => {
    const { container } = renderIn(<Accounts onCellsSave={() => {}} />);
    const keys = [...container.querySelectorAll<HTMLElement>("[data-cell-key]")].map(
      (cell) => cell.dataset.cellKey ?? "",
    );
    expect(keys.length).toBeGreaterThan(0);
    for (const key of keys) {
      // HTML parsing turns control characters into U+FFFD, so none may appear.
      expect([...key].every((char) => (char.codePointAt(0) ?? 0) >= 32)).toBe(true);
    }
    expect(keys).toContain(JSON.stringify(["meera", "mrr"]));
  });

  it("shows a header row per group with its count and totals, opening and closing from it", async () => {
    const user = userEvent.setup();
    renderIn(<Accounts grouping={["plan"]} />);
    const business = screen.getByRole("button", { name: "Business" });
    expect(business).toHaveAttribute("aria-expanded", "false");
    const row = business.closest("tr") as HTMLElement;
    expect(row).toHaveTextContent("2 customers");
    expect(row).toHaveTextContent("sum8410");
    expect(row).toHaveTextContent("sum112");
    expect(screen.queryByText("Hannah Becker")).not.toBeInTheDocument();
    await user.click(business);
    expect(business).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Hannah Becker")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Team" }).closest("tr")).toHaveTextContent(
      "1 customer",
    );
    // Group rows can't be edited.
    expect(row.querySelector("[data-cell-key]")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Expand all" }));
    expect(screen.getByText("Arjun Shah")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Collapse all" }));
    expect(screen.queryByText("Arjun Shah")).not.toBeInTheDocument();
  });

  it("regroups at once from the Group by select", async () => {
    const user = userEvent.setup();
    renderIn(<Accounts grouping={["plan"]} />);
    await user.click(screen.getByRole("combobox", { name: "Group by" }));
    await user.click(await screen.findByRole("option", { name: "Country" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "India" })).toBeInTheDocument());
    await user.click(screen.getByRole("combobox", { name: "Group by" }));
    await user.click(await screen.findByRole("option", { name: "None" }));
    await waitFor(() => expect(screen.getByText("Hannah Becker")).toBeInTheDocument());
  });

  it("edits a cell on double-click or Enter, keeps it with Enter and restores it with Esc", async () => {
    const user = userEvent.setup();
    renderIn(<Accounts onCellsSave={() => {}} />);
    const cell = screen.getByText("Hannah Becker").closest("td") as HTMLElement;
    await user.dblClick(cell);
    const input = screen.getByRole("textbox", { name: "Customer, Hannah Becker" });
    expect(input).toHaveValue("Hannah Becker");
    expect((input as HTMLInputElement).selectionStart).toBe(0);
    expect((input as HTMLInputElement).selectionEnd).toBe("Hannah Becker".length);
    await user.keyboard("Hannah Weber{Enter}");
    const edited = screen.getByText("Hannah Weber").closest("td") as HTMLElement;
    expect(edited).toHaveAttribute("data-edited");
    expect(edited).toHaveTextContent("Edited");
    expect(edited).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("1 change");
    await user.keyboard("{Enter}");
    await user.keyboard("Someone else{Escape}");
    expect(screen.getByText("Hannah Weber")).toBeInTheDocument();
  });

  it("moves to the next editable cell with Tab, keeping the value", async () => {
    const user = userEvent.setup();
    renderIn(<Accounts onCellsSave={() => {}} />);
    await user.dblClick(screen.getByText("Meera Iyer").closest("td") as HTMLElement);
    await user.keyboard("Meera R{Tab}");
    expect(screen.getByRole("textbox", { name: "MRR, Meera Iyer" })).toHaveValue("4810");
    await user.keyboard("{Escape}");
    expect(screen.getByText("Meera R")).toBeInTheDocument();
  });

  it("keeps a number editor open with Enter a number until it holds a number", async () => {
    const user = userEvent.setup();
    renderIn(<Accounts onCellsSave={() => {}} />);
    const cell = screen.getByText("1920").closest("td") as HTMLElement;
    cell.focus();
    await user.keyboard("{Enter}");
    const input = screen.getByRole("textbox", { name: "MRR, Arjun Shah" });
    await user.keyboard("twenty{Enter}");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Enter a number")).toBeInTheDocument();
    expect(input).toHaveAccessibleDescription("Enter a number");
    await user.clear(input);
    await user.keyboard("2,050{Enter}");
    expect(screen.getByText("2050")).toBeInTheDocument();
  });

  it("saves every change with onCellsSave, and Discard puts the old values back", async () => {
    const user = userEvent.setup();
    const onCellsSave = vi.fn();
    renderIn(<Accounts onCellsSave={onCellsSave} />);
    await user.dblClick(screen.getByText("Meera Iyer").closest("td") as HTMLElement);
    await user.keyboard("Meera R{Tab}5000{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent("2 changes");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(onCellsSave).toHaveBeenCalledWith([
      expect.objectContaining({
        rowId: "meera",
        columnId: "name",
        value: "Meera R",
        previous: "Meera Iyer",
      }),
      expect.objectContaining({ rowId: "meera", columnId: "mrr", value: 5000, previous: 4810 }),
    ]);
    expect(screen.queryByRole("button", { name: "Save changes" })).not.toBeInTheDocument();

    await user.dblClick(screen.getByText("Arjun Shah").closest("td") as HTMLElement);
    await user.keyboard("Arjun S{Enter}");
    await user.click(screen.getByRole("button", { name: "Discard" }));
    expect(screen.getByText("Arjun Shah")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("edits a select cell with a select of its options", async () => {
    const user = userEvent.setup();
    renderIn(<Accounts onCellsSave={() => {}} />);
    const cell = screen.getAllByText("Draft")[0]?.closest("td") as HTMLElement;
    fireEvent.doubleClick(cell);
    await user.click(await screen.findByRole("option", { name: "Live" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("1 change"));
  });

  it("has no axe violations with groups and an edited cell", async () => {
    const user = userEvent.setup();
    const { container } = renderIn(<Accounts grouping={["plan"]} onCellsSave={() => {}} />);
    await user.click(screen.getByRole("button", { name: "Expand all" }));
    await user.dblClick(screen.getByText("Hannah Becker").closest("td") as HTMLElement);
    await user.keyboard("Hannah W{Enter}");
    expect((await axe(container)).violations).toEqual([]);
  });
});
