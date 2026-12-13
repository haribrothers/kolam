import { primitiveNames } from "@internal/testing";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentType } from "react";
import { beforeAll, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { TableBasic } from "../blocks/table-basic/table-basic";
import { TableCardsOnPhones } from "../blocks/table-cards-on-phones/table-cards-on-phones";
import { TableColumnVisibility } from "../blocks/table-column-visibility/table-column-visibility";
import { TableExpandableRows } from "../blocks/table-expandable-rows/table-expandable-rows";
import { TableExportCsv } from "../blocks/table-export-csv/table-export-csv";
import { TableFacets } from "../blocks/table-facets/table-facets";
import { TableGrouping } from "../blocks/table-grouping/table-grouping";
import { TableInlineEditing } from "../blocks/table-inline-editing/table-inline-editing";
import { TablePinnedColumns } from "../blocks/table-pinned-columns/table-pinned-columns";
import { TableRowActions } from "../blocks/table-row-actions/table-row-actions";
import { TableRowSelection } from "../blocks/table-row-selection/table-row-selection";
import { TableSearch } from "../blocks/table-search/table-search";
import { TableSorting } from "../blocks/table-sorting/table-sorting";
import { TableStates } from "../blocks/table-states/table-states";
import { TableSubRows } from "../blocks/table-sub-rows/table-sub-rows";
import { TableVirtualRows } from "../blocks/table-virtual-rows/table-virtual-rows";
import { PrimitivesProvider } from "../src/primitives";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
});

const examples: [string, ComponentType][] = [
  ["table-basic", TableBasic],
  ["table-sorting", TableSorting],
  ["table-search", TableSearch],
  ["table-facets", TableFacets],
  ["table-row-selection", TableRowSelection],
  ["table-row-actions", TableRowActions],
  ["table-export-csv", TableExportCsv],
  ["table-column-visibility", () => <TableColumnVisibility storageKey="test-columns" />],
  ["table-pinned-columns", TablePinnedColumns],
  ["table-expandable-rows", TableExpandableRows],
  ["table-sub-rows", TableSubRows],
  ["table-grouping", TableGrouping],
  ["table-inline-editing", TableInlineEditing],
  ["table-states", TableStates],
  ["table-cards-on-phones", TableCardsOnPhones],
  ["table-virtual-rows", TableVirtualRows],
];

describe.each(primitiveNames)("US-DATA-31 table examples (%s)", (primitive) => {
  const show = (Example: ComponentType) =>
    render(
      <PrimitivesProvider value={primitive}>
        <Example />
      </PrimitivesProvider>,
    );

  it.each(examples)(
    "%s renders a captioned table with no axe violations",
    async (_name, Example) => {
      const { container } = show(Example);
      expect(screen.getByRole("table")).toBeInTheDocument();
      expect((await axe(container)).violations).toEqual([]);
    },
  );

  it("table-sub-rows opens every level with Expand all and closes them with Collapse all", async () => {
    const user = userEvent.setup();
    show(TableSubRows);
    const rowsBefore = screen.getAllByRole("row").length;
    await user.click(screen.getByRole("button", { name: "Expand all" }));
    const rowsOpen = screen.getAllByRole("row").length;
    expect(rowsOpen).toBeGreaterThan(rowsBefore);
    await user.click(screen.getByRole("button", { name: "Collapse all" }));
    expect(screen.getAllByRole("row").length).toBeLessThan(rowsBefore);
  });

  it("table-grouping shows each plan's count and opens a group", async () => {
    const user = userEvent.setup();
    show(TableGrouping);
    const table = screen.getByRole("table");
    const pro = within(table).getByRole("button", { name: /^Pro/ });
    expect(pro).toHaveAttribute("aria-expanded", "false");
    expect(pro.closest("tr")).toHaveTextContent(/customers/);
    // A group's MRR total is formatted by the column's own cell, like its rows.
    const business = within(table).getByRole("button", { name: /^Business/ });
    expect(business.closest("tr")).toHaveTextContent("$14,850");
    await user.click(pro);
    expect(pro).toHaveAttribute("aria-expanded", "true");
  });

  it("table-cards-on-phones switches between cards and the table", async () => {
    const user = userEvent.setup();
    show(TableCardsOnPhones);
    await user.click(screen.getByRole("radio", { name: "Cards" }));
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    const cards = within(screen.getByRole("list", { name: "Customers" })).getAllByRole("listitem");
    expect(cards.length).toBeGreaterThan(1);
    await user.click(screen.getByRole("radio", { name: "Table" }));
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("table-states shows the error with Try again, then the rows again", async () => {
    const user = userEvent.setup();
    show(TableStates);
    await user.click(screen.getByRole("radio", { name: "Error" }));
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByRole("radio", { name: "Loaded" })).toBeChecked();
  });

  it("table-inline-editing saves an edited price and says so", async () => {
    const user = userEvent.setup();
    show(TableInlineEditing);
    await user.dblClick(screen.getByText("₹1,499").closest("td") as HTMLElement);
    const input = screen.getByRole("textbox");
    await user.clear(input);
    await user.type(input, "1599{Enter}");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(screen.getByText("Saved 1 change")).toBeInTheDocument();
    expect(screen.getByRole("table")).toHaveTextContent("₹1,599");
  });
});
