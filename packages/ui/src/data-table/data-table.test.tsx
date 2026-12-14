import { primitiveNames } from "@internal/testing/primitives";
import {
  type ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ReactNode, useMemo, useState } from "react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import {
  DataTable,
  DataTableFacet,
  DataTableViewOptions,
  selectColumn,
  useColumnVisibility,
} from ".";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

afterEach(() => window.localStorage.clear());

interface Invoice {
  id: string;
  customer: string;
  status: "Paid" | "Due";
  amount: number;
}

const invoices: Invoice[] = [
  { id: "INV-3", customer: "Saffron Cafe", status: "Paid", amount: 1240 },
  { id: "INV-2", customer: "Nila Studios", status: "Due", amount: 860 },
  { id: "INV-1", customer: "Indigo Prints", status: "Due", amount: 2105 },
];

const columns: ColumnDef<Invoice>[] = [
  selectColumn((invoice) => invoice.customer),
  { accessorKey: "customer", header: "Customer", enableHiding: false, meta: { title: "Customer" } },
  {
    accessorKey: "status",
    header: "Status",
    enableSorting: false,
    filterFn: "arrIncludesSome",
    meta: { title: "Status" },
  },
  { accessorKey: "amount", header: "Amount", meta: { title: "Amount", numeric: true } },
];

function Invoices({
  status,
  data = invoices,
}: {
  status?: "idle" | "loading" | "error";
  data?: Invoice[];
}) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "amount", desc: true }]);
  const [picked, setPicked] = useState<string[]>([]);
  const [columnVisibility, setColumnVisibility] = useColumnVisibility("invoices-columns");
  const columnFilters = useMemo(
    () => (picked.length > 0 ? [{ id: "status", value: picked }] : []),
    [picked],
  );
  const table = useReactTable({
    data,
    columns,
    state: { sorting, columnFilters, columnVisibility },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    enableSortingRemoval: false,
    getRowId: (invoice) => invoice.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });
  return (
    <>
      <DataTableFacet
        title="Status"
        options={[
          { value: "Paid", label: "Paid", count: 1 },
          { value: "Due", label: "Due", count: 2 },
        ]}
        selected={picked}
        onSelectedChange={setPicked}
      />
      <DataTableViewOptions table={table} />
      <DataTable
        table={table}
        caption="Invoices"
        status={status}
        skeletonRows={4}
        error={<p>Couldn’t load invoices.</p>}
        empty={<p>No invoices yet.</p>}
      />
    </>
  );
}

const bodyRows = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[1]?.textContent);

describe.each(primitiveNames)("US-DATA-01 to US-DATA-06 DataTable (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  it("renders the rows sorted by the given column, with aria-sort on its header", () => {
    renderIn(<Invoices />);
    expect(screen.getByRole("table", { name: "Invoices" })).toBeInTheDocument();
    expect(bodyRows()).toEqual(["Indigo Prints", "Saffron Cafe", "Nila Studios"]);
    expect(screen.getByRole("columnheader", { name: "Amount" })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
    expect(screen.getByRole("columnheader", { name: "Status" })).not.toHaveAttribute("aria-sort");
  });

  it("flips the order when the sorted header is activated", async () => {
    const user = userEvent.setup();
    renderIn(<Invoices />);
    const amount = screen.getByRole("columnheader", { name: "Amount" });
    await user.click(within(amount).getByRole("button", { name: "Amount" }));
    expect(amount).toHaveAttribute("aria-sort", "ascending");
    expect(bodyRows()).toEqual(["Nila Studios", "Saffron Cafe", "Indigo Prints"]);
    within(amount).getByRole("button", { name: "Amount" }).focus();
    await user.keyboard("{Enter}");
    expect(amount).toHaveAttribute("aria-sort", "descending");
  });

  it("names each row checkbox after its row and selects the page from the header", async () => {
    const user = userEvent.setup();
    renderIn(<Invoices />);
    const all = screen.getByRole("checkbox", { name: "Select all rows" });
    await user.click(screen.getByRole("checkbox", { name: "Select Nila Studios" }));
    expect(screen.getByRole("checkbox", { name: "Select Nila Studios" })).toBeChecked();
    expect(all).toHaveAttribute("aria-checked", "mixed");
    await user.click(all);
    for (const name of ["Saffron Cafe", "Nila Studios", "Indigo Prints"]) {
      expect(screen.getByRole("checkbox", { name: `Select ${name}` })).toBeChecked();
    }
    await user.click(all);
    expect(screen.getByRole("checkbox", { name: "Select Nila Studios" })).not.toBeChecked();
  });

  it("filters by the picked facet values and shows them on the chip", async () => {
    const user = userEvent.setup();
    renderIn(<Invoices />);
    const chip = screen.getByRole("button", { name: /Status/ });
    expect(chip).toHaveAttribute("data-empty", "true");
    await user.click(chip);
    const list = await screen.findByRole("dialog", { name: "Status" });
    expect(within(list).getByText("2")).toBeInTheDocument();
    await user.click(within(list).getByRole("checkbox", { name: "Due" }));
    await waitFor(() => expect(bodyRows()).toEqual(["Indigo Prints", "Nila Studios"]));
    expect(screen.getByRole("button", { name: /Status/ })).toHaveAttribute("data-empty", "false");
  });

  it("lists only the hideable columns in View and keeps the hidden ones in localStorage", async () => {
    const user = userEvent.setup();
    renderIn(<Invoices />);
    await user.click(screen.getByRole("button", { name: "View" }));
    const menu = await screen.findByRole("menu");
    const items = within(menu).getAllByRole("menuitemcheckbox");
    expect(items.map((item) => item.textContent)).toEqual(["Status", "Amount"]);
    for (const item of items) expect(item).toHaveAttribute("aria-checked", "true");
    await user.click(within(menu).getByRole("menuitemcheckbox", { name: "Status" }));
    await waitFor(() =>
      expect(screen.queryByRole("columnheader", { name: "Status" })).not.toBeInTheDocument(),
    );
    expect(JSON.parse(window.localStorage.getItem("invoices-columns") ?? "[]")).toEqual(["status"]);
  });

  it("shows skeleton rows while loading, and the error or empty message in place of rows", () => {
    const { rerender } = renderIn(<Invoices status="loading" />);
    expect(screen.getByRole("table")).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByText("Saffron Cafe")).not.toBeInTheDocument();
    rerender(
      <PrimitivesProvider value={primitive}>
        <Invoices status="error" />
      </PrimitivesProvider>,
    );
    expect(screen.getByText("Couldn’t load invoices.")).toBeInTheDocument();
    rerender(
      <PrimitivesProvider value={primitive}>
        <Invoices data={[]} />
      </PrimitivesProvider>,
    );
    expect(screen.getByText("No invoices yet.")).toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    const { container } = renderIn(<Invoices />);
    expect((await axe(container)).violations).toEqual([]);
  });
});
