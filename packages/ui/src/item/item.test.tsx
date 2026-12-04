import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from ".";

function InvoiceRow({ onEdit = () => {} }: { onEdit?: () => void }) {
  return (
    <Item render={<a href="/invoices/1042" />}>
      <ItemContent>
        <ItemTitle>INV-1042 · Saffron Cafe</ItemTitle>
        <ItemDescription>Paid · $1,240.00</ItemDescription>
      </ItemContent>
      <ItemActions>
        <button type="button" onClick={onEdit}>
          Edit
        </button>
      </ItemActions>
    </Item>
  );
}

describe("US-CMP-22 Item", () => {
  it("makes a link row one Tab stop and its inner Edit button a separate one", async () => {
    render(
      <>
        <InvoiceRow />
        <button type="button">After</button>
      </>,
    );
    const link = screen.getByRole("link", { name: /INV-1042 · Saffron Cafe/ });
    const edit = screen.getByRole("button", { name: "Edit" });
    expect(link).toHaveAttribute("href", "/invoices/1042");
    // The button never sits inside the link: interactive content can't nest.
    expect(link.contains(edit)).toBe(false);
    await userEvent.tab();
    expect(link).toHaveFocus();
    await userEvent.tab();
    expect(edit).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
  });

  it("runs the inner action without following the row's link", async () => {
    const onEdit = vi.fn();
    render(<InvoiceRow onEdit={onEdit} />);
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(onEdit).toHaveBeenCalledOnce();
  });

  it("makes the row's main area cover the whole row, so it is clickable everywhere", () => {
    render(<InvoiceRow />);
    expect(screen.getByRole("link").className).toMatch(/after:absolute after:inset-0/);
  });

  it("renders as its child with asChild", () => {
    render(
      <Item asChild>
        <a href="/members/asha">
          <ItemTitle>Asha Kumar</ItemTitle>
          <ItemActions>
            <button type="button">Remove</button>
          </ItemActions>
        </a>
      </Item>,
    );
    const link = screen.getByRole("link", { name: "Asha Kumar" });
    expect(link).toHaveAttribute("data-slot", "item-main");
    expect(link.contains(screen.getByRole("button", { name: "Remove" }))).toBe(false);
  });

  it("is a listitem inside an ItemGroup list", () => {
    render(
      <ItemGroup aria-label="Members">
        <Item>
          <ItemTitle>Asha Kumar</ItemTitle>
        </Item>
        <Item>
          <ItemTitle>Ravi Shankar</ItemTitle>
        </Item>
      </ItemGroup>,
    );
    expect(screen.getByRole("list", { name: "Members" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("is 48 px at sm and 60 px at md, with each variant's tokens", () => {
    const { rerender } = render(<Item size="sm" data-testid="row" />);
    expect(screen.getByTestId("row").className).toMatch(/\bmin-h-12\b/);
    rerender(<Item data-testid="row" />);
    expect(screen.getByTestId("row").className).toMatch(/\bmin-h-15\b/);
    expect(screen.getByTestId("row").className).toMatch(/\bborder-border\b/);
    rerender(<Item variant="outline" data-testid="row" />);
    expect(screen.getByTestId("row").className).toMatch(/\bborder-input\b/);
    rerender(<Item variant="muted" data-testid="row" />);
    expect(screen.getByTestId("row").className).toMatch(/\bbg-muted\b/);
  });

  it("shows a check and says 'selected' on the selected row", () => {
    render(
      <Item selected render={<button type="button" />}>
        <ItemMedia>AK</ItemMedia>
        <ItemTitle>Asha Kumar</ItemTitle>
      </Item>,
    );
    const button = screen.getByRole("button", { name: /Asha Kumar, selected/ });
    expect(button.querySelector("svg")).not.toBeNull();
    expect(button.closest("[data-slot=item]")).toHaveAttribute("data-selected");
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <ItemGroup aria-label="Invoices">
        <InvoiceRow />
        <Item selected render={<button type="button" />}>
          <ItemTitle>Asha Kumar</ItemTitle>
        </Item>
        <Item variant="muted">
          <ItemContent>
            <ItemTitle>Ravi Shankar</ItemTitle>
            <ItemDescription>ravi@acme.dev</ItemDescription>
          </ItemContent>
        </Item>
      </ItemGroup>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
