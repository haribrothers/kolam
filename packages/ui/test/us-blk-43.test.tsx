import { primitiveNames } from "@internal/testing";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  ProductDetail01,
  type ProductDetail01Props,
} from "../blocks/product-detail-01/product-detail-01";
import { sampleProduct } from "../blocks/product-detail-01/sample-data";
import { PrimitivesProvider } from "../src/primitives";
import { toast } from "../src/toast";
import { purgeClosedToasts } from "../src/toast/styles";

const cartKey = "kolam-storefront-01-cart";
beforeEach(() => localStorage.clear());
afterEach(() => {
  act(() => {
    toast.dismiss();
    purgeClosedToasts();
  });
  localStorage.clear();
});

describe.each(primitiveNames)("US-BLK-43 Choosing and buying (%s)", (name) => {
  const page = (props: ProductDetail01Props) => (
    <PrimitivesProvider value={name}>
      {/* The app's own landmark, as a page around the block has it. */}
      <main>
        <ProductDetail01 {...props} />
      </main>
    </PrimitivesProvider>
  );
  const show = (props: ProductDetail01Props = {}) => render(page(props));
  const button = (label: string) => screen.getByRole("button", { name: label });
  const quantity = () => screen.getByRole("textbox", { name: "Quantity" });
  const kept = () => JSON.parse(localStorage.getItem(cartKey) ?? "[]");
  const openPin = async () => {
    await userEvent.click(button("Change PIN code"));
    return screen.findByLabelText("PIN code");
  };

  it("says what it is, where it is in the shop and what it costs", () => {
    show({ shopHref: "/shop", reviewsHref: "#reviews" });
    const path = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(path).toHaveTextContent("ShopKitchenMugs");
    expect(screen.getByRole("link", { name: "Shop" })).toHaveAttribute("href", "/shop");
    expect(path.querySelectorAll("a")[1]).toHaveAttribute("href", "/shop?category=kitchen");
    expect(screen.getByRole("heading", { level: 1, name: "Kolam Mug, Indigo" })).toBeVisible();
    expect(screen.getByRole("link", { name: "214 reviews" }).parentElement).toHaveTextContent(
      "Rated 4.8 out of 5 · 214 reviews",
    );
    expect(screen.getByText("₹1,200")).toHaveClass("tabular-nums");
    expect(screen.getByText("Inclusive of all taxes")).toBeVisible();
    expect(
      screen.getByText(
        "Wheel-thrown in Khurja and hand-painted with a five-dot kolam. Holds 320 ml. Microwave and dishwasher safe.",
      ),
    ).toBeVisible();
  });

  it("names the picked glaze and keeps the photos", async () => {
    show();
    const group = screen.getByRole("radiogroup", { name: "Glaze:" });
    expect(group.parentElement).toHaveTextContent("Glaze: Indigo");
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    const photos = () => [...document.querySelectorAll("img")].map((one) => one.src);
    const before = photos();
    await userEvent.click(screen.getByRole("radio", { name: "Mustard" }));
    expect(group.parentElement).toHaveTextContent("Glaze: Mustard");
    expect(screen.getByRole("radio", { name: "Mustard" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Indigo" })).not.toBeChecked();
    expect(photos()).toEqual(before);
  });

  it("counts from 1 to 10 and stops at both ends", async () => {
    show();
    expect(quantity()).toHaveValue("1");
    expect(button("Decrease")).toBeDisabled();
    await userEvent.click(button("Increase"));
    expect(quantity()).toHaveValue("2");
    expect(button("Decrease")).toBeEnabled();
    await userEvent.clear(quantity());
    await userEvent.type(quantity(), "10");
    await userEvent.tab();
    expect(quantity()).toHaveValue("10");
    expect(button("Increase")).toBeDisabled();
  });

  it("adds the quantity to the cart and says so", async () => {
    show();
    await userEvent.click(button("Increase"));
    await userEvent.click(button("Add to cart"));
    expect(screen.getByRole("link", { name: "Cart, 2 items" })).toBeVisible();
    expect(kept()).toEqual([{ id: "kolam-mug-indigo", quantity: 2 }]);
    expect((await screen.findAllByText("Added Kolam Mug, Indigo to cart"))[0]).toBeVisible();
  });

  it("opens the checkout from the toast", async () => {
    const onCheckout = vi.fn();
    show({ onCheckout });
    await userEvent.click(button("Add to cart"));
    // A plain click: jsdom lacks the pointer capture that a press on a toast asks for.
    fireEvent.click(await screen.findByRole("button", { name: "View cart" }));
    expect(onCheckout).toHaveBeenCalledOnce();
  });

  it("adds one when the quantity was cleared", async () => {
    show();
    await userEvent.clear(quantity());
    await userEvent.click(button("Add to cart"));
    expect(kept()).toEqual([{ id: "kolam-mug-indigo", quantity: 1 }]);
  });

  it("adds the glaze's own product when it has one", async () => {
    const glazes = sampleProduct.glazes.map((glaze) =>
      glaze.id === "terracotta" ? { ...glaze, productId: "clay-diya-pair" } : glaze,
    );
    show({ product: { ...sampleProduct, glazes } });
    await userEvent.click(screen.getByRole("radio", { name: "Terracotta" }));
    await userEvent.click(button("Add to cart"));
    expect(kept()).toEqual([{ id: "clay-diya-pair", quantity: 1 }]);
  });

  it("has the mug in the cart by the time Buy now opens the checkout", async () => {
    const seen: unknown[] = [];
    show({ onCheckout: () => seen.push(kept()) });
    await userEvent.click(button("Buy now"));
    expect(seen).toEqual([[{ id: "kolam-mug-indigo", quantity: 1 }]]);
  });

  it("refuses a PIN code that isn't six digits", async () => {
    show();
    const pin = await openPin();
    expect(pin).toHaveValue("560025");
    expect(pin).toHaveAttribute("inputmode", "numeric");
    expect(pin).toHaveAttribute("autocomplete", "postal-code");
    for (const wrong of ["5600", "56002a", "5600251"]) {
      await userEvent.clear(pin);
      await userEvent.type(pin, wrong);
      await userEvent.click(button("Check delivery"));
      expect(pin).toHaveAccessibleDescription("Enter a 6-digit PIN code.");
      expect(pin).toBeInvalid();
      expect(pin).toHaveFocus();
    }
  });

  it("delivers to the new PIN code, and gives the focus back", async () => {
    const onPinChange = vi.fn();
    const { rerender } = show({ onPinChange });
    const line = () => screen.getByText(/Delivers by/).closest("p");
    expect(line()).toHaveTextContent("Delivers by Thu, 3 Dec to 560025");
    const pin = await openPin();
    await userEvent.clear(pin);
    await userEvent.type(pin, "600004{Enter}");
    expect(onPinChange).toHaveBeenCalledExactlyOnceWith("600004");
    await waitFor(() => expect(screen.queryByLabelText("PIN code")).not.toBeInTheDocument());
    await waitFor(() => expect(button("Change PIN code")).toHaveFocus());
    rerender(page({ onPinChange, arrival: "Fri, 4 Dec" }));
    expect(line()).toHaveTextContent("Delivers by Fri, 4 Dec to 600004");
    expect(line()).toHaveAttribute("role", "status");
    expect(JSON.stringify({ ...localStorage })).not.toContain("600004");
  });

  it("opens on Size and care, with the other two closed", async () => {
    show();
    expect(button("Size and care")).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByText(
        "9 cm tall, 8 cm wide, 320 ml. Microwave and dishwasher safe. Avoid sudden temperature changes.",
      ),
    ).toBeVisible();
    for (const label of ["Made by", "Shipping and returns"]) {
      expect(button(label)).toHaveAttribute("aria-expanded", "false");
      await userEvent.click(button(label));
      expect(button(label)).toHaveAttribute("aria-expanded", "true");
    }
  });

  it("has no accessibility problems, closed or with the PIN code open", async () => {
    show({ reviewsHref: "#reviews" });
    expect((await axe(document.body)).violations).toEqual([]);
    await openPin();
    await userEvent.clear(screen.getByLabelText("PIN code"));
    await userEvent.click(button("Check delivery"));
    expect((await axe(document.body)).violations).toEqual([]);
  });
});
