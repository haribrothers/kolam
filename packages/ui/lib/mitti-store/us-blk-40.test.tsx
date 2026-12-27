import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { type CartItem, MittiCartProvider } from "./cart";
import { MittiHeader, type MittiHeaderProps, mittiLinks } from "./mitti-header";

const header = (props: Partial<MittiHeaderProps> = {}, items: CartItem[] = []) =>
  render(
    <MittiCartProvider initialItems={items}>
      <MittiHeader
        homeHref="/shop"
        links={mittiLinks("/shop", "/journal")}
        searchHref="/shop"
        accountHref="/account"
        cartHref="/cart"
        {...props}
      />
    </MittiCartProvider>,
  );

beforeEach(() => localStorage.clear());

describe("US-BLK-40 the shop's header", () => {
  it("shows the offer, the logo, the shop's links, the search, the account and the cart", () => {
    header({ currentHref: "/shop?category=kitchen" }, [{ id: "kolam-mug-indigo", quantity: 4 }]);
    expect(
      screen.getByText("Free shipping on orders over ₹2,000 · Easy 7-day returns"),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "mitti" })).toHaveAttribute("href", "/shop");
    const nav = within(screen.getByRole("navigation", { name: "Shop" }));
    expect(
      nav.getAllByRole("link").map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["Shop all", "/shop"],
      ["Kitchen", "/shop?category=kitchen"],
      ["Textiles", "/shop?category=textiles"],
      ["Decor", "/shop?category=decor"],
      ["Festive", "/shop?category=festive"],
      ["Journal", "/journal"],
    ]);
    expect(nav.getByRole("link", { name: "Kitchen" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByPlaceholderText("Search mugs, planters…")).toHaveAccessibleName(
      "Search Mitti",
    );
    expect(screen.getByRole("link", { name: "Account" })).toHaveAttribute("href", "/account");
    expect(screen.getByRole("link", { name: "Cart, 4 items" })).toHaveAttribute("href", "/cart");
  });

  it("counts one item in the singular, and shows no number on an empty cart", () => {
    const { unmount } = header({}, [{ id: "kolam-mug-indigo", quantity: 1 }]);
    expect(screen.getByRole("link", { name: "Cart, 1 item" })).toHaveTextContent("1");
    unmount();
    localStorage.clear();
    header();
    expect(screen.getByRole("link", { name: "Cart, 0 items" })).toHaveTextContent("");
  });

  it("sends a search to its page, and reports the text where results show as someone types", async () => {
    const user = userEvent.setup();
    const { unmount } = header();
    const field = screen.getByPlaceholderText("Search mugs, planters…");
    expect(field).toHaveAttribute("name", "q");
    expect(field.closest("form")).toHaveAttribute("action", "/shop");
    unmount();
    const onQueryChange = vi.fn();
    header({ query: "", onQueryChange });
    await user.type(screen.getByPlaceholderText("Search mugs, planters…"), "m");
    expect(onQueryChange).toHaveBeenCalledWith("m");
  });

  it("opens a menu with every link and the account, and closes it on a pick", async () => {
    const user = userEvent.setup();
    const onLinkClick = vi.fn((_link, event) => event.preventDefault());
    header({ onLinkClick });
    await user.click(screen.getByRole("button", { name: "Menu" }));
    const menu = within(await screen.findByRole("dialog", { name: "Shop Mitti" }));
    expect(menu.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Shop all",
      "Kitchen",
      "Textiles",
      "Decor",
      "Festive",
      "Journal",
      "Account",
    ]);
    await user.click(menu.getByRole("link", { name: "Decor" }));
    expect(onLinkClick).toHaveBeenCalledWith(
      { label: "Decor", href: "/shop?category=decor" },
      expect.anything(),
    );
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});
