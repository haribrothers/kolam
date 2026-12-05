import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import { Pagination, pageItems } from ".";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const visibleText = (nav: HTMLElement) =>
  within(nav)
    .getAllByRole("listitem")
    .map((item) => item.textContent)
    .filter(Boolean);

describe("US-CMP-16 pageItems", () => {
  it("lists the first and last pages, the current one's neighbours and ellipses", () => {
    expect(pageItems(2, 10)).toEqual([1, 2, 3, "ellipsis", 10]);
    expect(pageItems(1, 10)).toEqual([1, 2, "ellipsis", 10]);
    expect(pageItems(5, 10)).toEqual([1, "ellipsis", 4, 5, 6, "ellipsis", 10]);
    expect(pageItems(10, 10)).toEqual([1, "ellipsis", 9, 10]);
    expect(pageItems(4, 10)).toEqual([1, 2, 3, 4, 5, "ellipsis", 10]);
    expect(pageItems(1, 1)).toEqual([1]);
    expect(pageItems(2, 3)).toEqual([1, 2, 3]);
  });
});

// Pagination has no primitive of its own; its page size picker is the installed select.
describe.each(eachPrimitive({ "base-ui": Pagination, radix: Pagination }))(
  "US-CMP-16 Pagination (%s select)",
  (primitive) => {
    const renderIn = (ui: ReactNode) =>
      render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

    it('shows "1 2 3 … 10" on page 2 of 10 with page 2 marked current', () => {
      renderIn(<Pagination page={2} pageCount={10} />);
      const nav = screen.getByRole("navigation", { name: "Pagination" });
      expect(visibleText(nav)).toEqual(["1", "2", "3", "…", "10"]);
      const current = within(nav).getByRole("button", { name: "2" });
      expect(current).toHaveAttribute("aria-current", "page");
      expect(within(nav).getByRole("button", { name: "3" })).not.toHaveAttribute("aria-current");
      expect(within(nav).getByRole("button", { name: "Previous page" })).toBeEnabled();
      expect(within(nav).getByRole("button", { name: "Next page" })).toBeEnabled();
    });

    it('shows "Page 2 of 10" in the compact variant', () => {
      renderIn(<Pagination page={2} pageCount={10} variant="compact" />);
      const nav = screen.getByRole("navigation", { name: "Pagination" });
      expect(nav).toHaveTextContent("Page 2 of 10");
      expect(
        within(nav)
          .getAllByRole("button")
          .map((b) => b.getAttribute("aria-label")),
      ).toEqual(["Previous page", "Next page"]);
    });

    it("calls onPageChange from pages and the arrows, and every control is a Tab stop", async () => {
      const user = userEvent.setup();
      const onPageChange = vi.fn();
      renderIn(<Pagination page={2} pageCount={10} onPageChange={onPageChange} />);
      await user.click(screen.getByRole("button", { name: "10" }));
      expect(onPageChange).toHaveBeenLastCalledWith(10);
      await user.click(screen.getByRole("button", { name: "Next page" }));
      expect(onPageChange).toHaveBeenLastCalledWith(3);
      await user.click(screen.getByRole("button", { name: "Previous page" }));
      expect(onPageChange).toHaveBeenLastCalledWith(1);
      (document.activeElement as HTMLElement).blur();
      const order: (string | null)[] = [];
      for (let i = 0; i < 6; i++) {
        await user.tab();
        const el = document.activeElement as HTMLElement;
        order.push(el.getAttribute("aria-label") ?? el.textContent);
      }
      expect(order).toEqual(["Previous page", "1", "2", "3", "10", "Next page"]);
    });

    it("disables Previous on the first page and Next on the last", () => {
      const { rerender } = renderIn(<Pagination page={1} pageCount={10} />);
      expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
      rerender(
        <PrimitivesProvider value={primitive}>
          <Pagination page={10} pageCount={10} />
        </PrimitivesProvider>,
      );
      expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
    });

    it("renders real links from getHref", () => {
      renderIn(<Pagination page={1} pageCount={10} getHref={(n) => `/results?page=${n}`} />);
      const nav = screen.getByRole("navigation");
      expect(within(nav).getByRole("link", { name: "2" })).toHaveAttribute(
        "href",
        "/results?page=2",
      );
      expect(within(nav).getByRole("link", { name: "1" })).toHaveAttribute("aria-current", "page");
      expect(within(nav).getByRole("link", { name: "Next page" })).toHaveAttribute(
        "href",
        "/results?page=2",
      );
      const previous = within(nav).getByRole("link", { name: "Previous page" });
      expect(previous).toHaveAttribute("aria-disabled", "true");
      expect(previous).not.toHaveAttribute("href");
      expect(within(nav).queryByRole("button")).toBeNull();
    });

    it("uses 32 px controls that grow to 44 on touch screens", () => {
      renderIn(<Pagination page={2} pageCount={10} />);
      const page = screen.getByRole("button", { name: "3" });
      expect(page.className).toMatch(/\bh-control-sm\b/);
      expect(page.className).toMatch(/pointer-coarse:min-h-touch-min/);
    });

    it("offers a page size picker", async () => {
      const user = userEvent.setup();
      const onPageSizeChange = vi.fn();
      renderIn(
        <Pagination
          page={1}
          pageCount={4}
          pageSize={25}
          pageSizeOptions={[10, 25, 50]}
          onPageSizeChange={onPageSizeChange}
        />,
      );
      const picker = screen.getByRole("combobox", { name: "Rows per page" });
      expect(picker).toHaveTextContent("25");
      await user.click(picker);
      await user.click(await screen.findByRole("option", { name: "50" }));
      expect(onPageSizeChange).toHaveBeenCalledWith(50);
    });

    it("has no axe violations", async () => {
      const { container } = renderIn(
        <>
          <Pagination page={2} pageCount={10} />
          <Pagination aria-label="Compact" variant="compact" page={2} pageCount={10} />
          <Pagination aria-label="Links" page={1} pageCount={10} getHref={(n) => `?page=${n}`} />
          <Pagination aria-label="Sized" page={1} pageCount={2} pageSizeOptions={[10, 25]} />
        </>,
      );
      await act(async () => {});
      expect((await axe(container)).violations).toEqual([]);
    });
  },
);
