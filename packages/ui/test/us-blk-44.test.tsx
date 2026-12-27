import { primitiveNames } from "@internal/testing";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sampleCart } from "../blocks/storefront-01/sample-data";
import { Storefront01, type Storefront01Props } from "../blocks/storefront-01/storefront-01";
import { PrimitivesProvider } from "../src/primitives";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
  Element.prototype.getAnimations ??= () => [];
  window.scrollTo = () => {};
});
beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/shop");
});

describe.each(primitiveNames)("US-BLK-44 The shop on a phone (%s)", (name) => {
  const show = (props: Storefront01Props = {}) =>
    render(
      <PrimitivesProvider value={name}>
        <Storefront01 initialItems={sampleCart} shopHref="/shop" cartHref="/checkout" {...props} />
      </PrimitivesProvider>,
    );
  const bar = () => document.querySelector("[data-slot=storefront-cart-bar]");
  const tabs = () => within(screen.getByRole("navigation", { name: "Shop tabs" }));

  it("has a menu button, the logo, the cart and its own search line", () => {
    show();
    const header = within(screen.getByRole("banner"));
    expect(header.getByRole("button", { name: "Menu" })).toBeInTheDocument();
    expect(header.getByRole("link", { name: "mitti" })).toHaveAttribute("href", "/shop");
    expect(header.getByRole("link", { name: "Cart, 4 items" })).toHaveAttribute(
      "href",
      "/checkout",
    );
    expect(header.getByPlaceholderText("Search Mitti")).toBeInTheDocument();
  });

  it("shows what is in the cart over the tabs, and hides that when it is empty", () => {
    const { unmount } = show();
    expect(bar()).toHaveTextContent(/^4 items · ₹7,450View cart$/);
    expect(bar()).toHaveAttribute("href", "/checkout");
    unmount();
    localStorage.clear();
    show({ initialItems: [] });
    expect(bar()).toBeNull();
  });

  it("counts a product that is added", async () => {
    show({ initialItems: [{ id: "clay-diya-pair", quantity: 1 }] });
    expect(bar()).toHaveTextContent("1 item · ₹1,450");
    await userEvent.click(screen.getByRole("button", { name: "Add to cart, Kolam Mug, Indigo" }));
    expect(bar()).toHaveTextContent("2 items · ₹2,650");
  });

  it("has the four tabs, and marks the one on show", async () => {
    show();
    const links = tabs().getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(["Shop", "Search", "Saved", "Account"]);
    expect(links[0]).toHaveAttribute("aria-current", "page");
    await userEvent.click(tabs().getByRole("link", { name: "Saved" }));
    expect(tabs().getByRole("link", { name: "Saved" })).toHaveAttribute("aria-current", "page");
    expect(tabs().getByRole("link", { name: "Shop" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Saved");
    expect(screen.getByText("Nothing saved yet.")).toBeVisible();
    await userEvent.click(tabs().getByRole("link", { name: "Shop" }));
    expect(screen.getAllByRole("article")).toHaveLength(8);
  });

  it("keeps the bars above the phone's home indicator", () => {
    show();
    expect(screen.getByRole("navigation", { name: "Shop tabs" })).toHaveClass(
      "pb-[env(safe-area-inset-bottom)]",
    );
  });
});
