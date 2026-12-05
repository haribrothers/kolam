import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  type TableProps,
  TableRow,
} from ".";

function Invoices(props: TableProps) {
  return (
    <Table {...props}>
      <TableCaption>Invoices</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Invoice</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead>Status</TableHead>
          <TableHead numeric>Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>INV-1042</TableCell>
          <TableCell>Saffron Cafe</TableCell>
          <TableCell>Paid</TableCell>
          <TableCell numeric>$1,240.00</TableCell>
        </TableRow>
        <TableRow selected>
          <TableCell>INV-1041</TableCell>
          <TableCell>Nila Studios</TableCell>
          <TableCell>Due soon</TableCell>
          <TableCell numeric>$860.00</TableCell>
        </TableRow>
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={3}>Total</TableCell>
          <TableCell numeric>$2,100.00</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}

describe("US-CMP-22 Table", () => {
  it("is named by its caption", () => {
    render(<Invoices />);
    const table = screen.getByRole("table", { name: "Invoices" });
    expect(within(table).getAllByRole("columnheader")).toHaveLength(4);
    expect(screen.getByRole("columnheader", { name: "Invoice" })).toHaveAttribute("scope", "col");
  });

  it("right-aligns amounts with tabular figures", () => {
    render(<Invoices />);
    const amount = screen.getByRole("cell", { name: "$1,240.00" });
    expect(amount.className).toMatch(/\btext-end\b/);
    expect(amount.className).toMatch(/\btabular-nums\b/);
    expect(screen.getByRole("columnheader", { name: "Amount" }).className).toMatch(/\btext-end\b/);
  });

  it("follows the page's row height by default and sets compact density on the table", () => {
    const { rerender, container } = render(<Invoices />);
    const box = container.querySelector("[data-slot=table-container]") as HTMLElement;
    expect(box).not.toHaveAttribute("data-density");
    expect(screen.getAllByRole("row")[1]?.className).toMatch(/\bh-table-row\b/);
    rerender(<Invoices density="compact" />);
    // kolam.css sets --table-row to 32 px under [data-density=compact].
    expect(box).toHaveAttribute("data-density", "compact");
  });

  it("keeps the first column fixed while the table scrolls sideways", () => {
    const { container } = render(<Invoices />);
    expect(container.querySelector("[data-slot=table-container]")?.className).toMatch(
      /\boverflow-auto\b/,
    );
    expect(screen.getByRole("table").className).toMatch(/\[&_tr>:first-child\]:sticky/);
  });

  it("keeps the header in view with stickyHeader", () => {
    render(<Invoices stickyHeader />);
    expect(screen.getByRole("columnheader", { name: "Invoice" }).className).toMatch(
      /\bsticky top-0\b/,
    );
  });

  it("shows skeleton rows and aria-busy while loading", () => {
    const { container, rerender } = render(<Invoices loading />);
    const table = screen.getByRole("table", { name: "Invoices" });
    expect(table).toHaveAttribute("aria-busy", "true");
    const skeletonRows = container.querySelectorAll("[data-slot=table-skeleton-row]");
    expect(skeletonRows).toHaveLength(4);
    // One skeleton cell per column, counted from the header.
    expect(skeletonRows[0]?.querySelectorAll("td")).toHaveLength(4);
    expect(screen.queryByText("Saffron Cafe")).toBeNull();
    rerender(<Invoices />);
    expect(table).not.toHaveAttribute("aria-busy");
    expect(screen.getByText("Saffron Cafe")).toBeInTheDocument();
  });

  it("highlights body rows on hover and gives the selected row the active background", () => {
    render(<Invoices striped />);
    const [header, first, second] = screen.getAllByRole("row");
    expect(header?.className).not.toMatch(/hover:bg-hover/);
    expect(first?.className).toMatch(/hover:bg-hover/);
    expect(first?.className).toMatch(/even:bg-muted/);
    expect(second).toHaveAttribute("data-selected");
    expect(second?.className).toMatch(/data-selected:bg-nav-active/);
  });

  it("makes a sortable heading a button and sets aria-sort", async () => {
    const onSort = vi.fn();
    const { rerender } = render(
      <Table>
        <TableCaption>Invoices</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead sort="ascending" onSort={onSort}>
              Invoice
            </TableHead>
            <TableHead>Customer</TableHead>
          </TableRow>
        </TableHeader>
      </Table>,
    );
    const heading = screen.getByRole("columnheader", { name: "Invoice" });
    expect(heading).toHaveAttribute("aria-sort", "ascending");
    expect(screen.getByRole("columnheader", { name: "Customer" })).not.toHaveAttribute("aria-sort");
    await userEvent.click(within(heading).getByRole("button", { name: "Invoice" }));
    expect(onSort).toHaveBeenCalledOnce();
    rerender(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead onSort={onSort}>Invoice</TableHead>
          </TableRow>
        </TableHeader>
      </Table>,
    );
    expect(screen.getByRole("columnheader")).toHaveAttribute("aria-sort", "none");
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <Invoices striped stickyHeader />
        <Table loading>
          <TableCaption>Loading invoices</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody />
        </Table>
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
