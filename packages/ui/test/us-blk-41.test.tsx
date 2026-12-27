import { primitiveNames } from "@internal/testing";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { sampleCart } from "../blocks/storefront-01/sample-data";
import { Storefront01 } from "../blocks/storefront-01/storefront-01";
import { PrimitivesProvider } from "../src/primitives";
import { dismissToast } from "../src/toast/styles";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
  Element.prototype.getAnimations ??= () => [];
});
beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/shop");
});
afterEach(() => act(() => dismissToast()));

describe.each(primitiveNames)("US-BLK-41 Save and add from the grid (%s)", (name) => {
  const show = () =>
    render(
      <PrimitivesProvider value={name}>
        <Storefront01 initialItems={sampleCart} shopHref="/shop" cartHref="#cart" />
      </PrimitivesProvider>,
    );
  const mug = () => within(screen.getAllByRole("article")[0] as HTMLElement);

  it("shows Add to cart over the photo on hover and on focus", () => {
    show();
    const add = mug().getByRole("button", { name: "Add to cart, Kolam Mug, Indigo" });
    expect(add).toHaveClass(
      "opacity-0",
      "group-hover:opacity-100",
      "group-focus-within:opacity-100",
    );
    // On a touch screen it is always there, in a row of its own under the price.
    expect(add).toHaveClass("pointer-coarse:opacity-100", "pointer-coarse:row-start-4");
  });

  it("adds one, counts it in the header and says so, with a way to the cart", async () => {
    show();
    await userEvent.click(mug().getByRole("button", { name: /^Add to cart/ }));
    expect(screen.getByRole("link", { name: "Cart, 5 items" })).toBeInTheDocument();
    expect(await screen.findByText("Added Kolam Mug, Indigo to cart")).toBeInTheDocument();
    const followed = vi.fn((event: Event) => event.preventDefault());
    screen.getByRole("link", { name: "Cart, 5 items" }).addEventListener("click", followed);
    await userEvent.click(screen.getByRole("button", { name: "View cart" }));
    expect(followed).toHaveBeenCalledOnce();
  });

  it("saves with the heart, which fills with the accent colour", async () => {
    show();
    const heart = mug().getByRole("button", { name: "Save Kolam Mug, Indigo" });
    expect(heart).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(heart);
    expect(heart).toHaveAttribute("aria-pressed", "true");
    expect(heart.querySelector("svg")).toHaveClass("in-aria-pressed:fill-accent");
    expect(localStorage.getItem("kolam-storefront-01-saved")).toBe('["kolam-mug-indigo"]');
    await userEvent.click(heart);
    expect(heart).toHaveAttribute("aria-pressed", "false");
  });

  it("keeps the cart for the next page, as ids and quantities only", async () => {
    const { unmount } = show();
    await userEvent.click(mug().getByRole("button", { name: /^Add to cart/ }));
    expect(JSON.parse(localStorage.getItem("kolam-storefront-01-cart") ?? "")).toEqual([
      { id: "kolam-mug-indigo", quantity: 3 },
      { id: "stoneware-bowl-set-of-4", quantity: 1 },
      { id: "clay-diya-pair", quantity: 1 },
    ]);
    unmount();
    show();
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Cart, 5 items" })).toBeInTheDocument(),
    );
  });
});
