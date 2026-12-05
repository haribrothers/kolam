import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeAll, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import { Breadcrumb } from ".";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const path = [
  { label: "Home", href: "/" },
  { label: "Docs", href: "/docs" },
  { label: "Components", href: "/docs/components" },
  { label: "Forms", href: "/docs/components/forms" },
  { label: "Field" },
];

// Breadcrumb has no primitive of its own; its ellipsis menu is the installed dropdown menu.
describe.each(eachPrimitive({ "base-ui": Breadcrumb, radix: Breadcrumb }))(
  "US-CMP-16 Breadcrumb (%s menu)",
  (primitive) => {
    const renderIn = (ui: ReactNode) =>
      render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

    it('shows "Home / Docs / Button" with "Button" as plain text marked as the current page', () => {
      renderIn(
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Docs", href: "/docs" },
            { label: "Button", href: "/docs/button" },
          ]}
        />,
      );
      const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
      const items = within(nav).getAllByRole("listitem");
      expect(items.map((item) => item.textContent)).toEqual(["Home", "Docs", "Button"]);
      expect(within(nav).getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
      expect(within(nav).getByRole("link", { name: "Docs" })).toHaveAttribute("href", "/docs");
      expect(within(nav).queryByRole("link", { name: "Button" })).toBeNull();
      const current = within(nav).getByText("Button");
      expect(current).toHaveAttribute("aria-current", "page");
      expect(current.tagName).toBe("SPAN");
    });

    it("makes each link a Tab stop", async () => {
      const user = userEvent.setup();
      renderIn(<Breadcrumb items={path.slice(0, 3).concat({ label: "Field" })} />);
      await user.tab();
      expect(screen.getByRole("link", { name: "Home" })).toHaveFocus();
      await user.tab();
      expect(screen.getByRole("link", { name: "Docs" })).toHaveFocus();
      await user.tab();
      expect(screen.getByRole("link", { name: "Components" })).toHaveFocus();
    });

    it("collapses the middle levels behind an ellipsis when longer than maxItems", () => {
      renderIn(<Breadcrumb items={path} maxItems={3} />);
      const nav = screen.getByRole("navigation");
      expect(
        within(nav)
          .getAllByRole("listitem")
          .map((item) => item.textContent),
      ).toEqual(["Home", "", "Forms", "Field"]);
      expect(within(nav).getByRole("button", { name: "Show hidden levels" })).toHaveAttribute(
        "aria-haspopup",
        "menu",
      );
    });

    it("opens a menu of the hidden levels as links from the ellipsis", async () => {
      const user = userEvent.setup();
      renderIn(<Breadcrumb items={path} maxItems={3} />);
      screen.getByRole("button", { name: "Show hidden levels" }).focus();
      await user.keyboard("{Enter}");
      const menu = await screen.findByRole("menu");
      const links = within(menu).getAllByRole("menuitem");
      expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
        ["Docs", "/docs"],
        ["Components", "/docs/components"],
      ]);
      expect(links.every((link) => link.tagName === "A")).toBe(true);
      await waitFor(() => expect(links[0]).toHaveFocus());
    });

    it("shows every level when the path fits", () => {
      renderIn(<Breadcrumb items={path} maxItems={5} />);
      expect(screen.queryByRole("button")).toBeNull();
      expect(screen.getAllByRole("link")).toHaveLength(4);
    });

    it("has no axe violations, closed and open", async () => {
      const user = userEvent.setup();
      const { container } = renderIn(
        <>
          <Breadcrumb items={path.slice(0, 3)} />
          <Breadcrumb items={path} maxItems={3} aria-label="Collapsed breadcrumb" />
        </>,
      );
      expect((await axe(container)).violations).toEqual([]);
      await user.click(screen.getByRole("button", { name: "Show hidden levels" }));
      await screen.findByRole("menu");
      await act(async () => {});
      const open = await axe(document.body, { rules: { region: { enabled: false } } });
      expect(open.violations).toEqual([]);
    });
  },
);
