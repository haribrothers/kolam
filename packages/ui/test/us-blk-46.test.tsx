import { primitiveNames } from "@internal/testing";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Checkout01, type Checkout01Props } from "../blocks/checkout-01/checkout-01";
import { PrimitivesProvider } from "../src/primitives";

const cartKey = "kolam-storefront-01-cart";
beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe.each(primitiveNames)("US-BLK-46 Coupon and order summary (%s)", (name) => {
  const show = (props: Checkout01Props = {}) =>
    render(
      <PrimitivesProvider value={name}>
        <Checkout01 {...props} />
      </PrimitivesProvider>,
    );
  const summary = () => screen.getByRole("region", { name: "Order summary" });
  const code = () => screen.getByLabelText("Coupon code");
  const apply = async (text: string) => {
    await userEvent.type(code(), text);
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));
  };
  const sum = (label: string) => within(summary()).getByText(label).nextElementSibling;
  const total = () => within(summary()).getByText("Total").parentElement;
  const pay = () => screen.getByRole("button", { name: /^Pay/ });

  it("shows each item's photo, quantity, name, unit price and line total", () => {
    show();
    const rows = within(screen.getByRole("list", { name: "Items" })).getAllByRole("listitem");
    expect(rows).toHaveLength(3);
    const [mug] = rows;
    expect(mug?.querySelector("img")).toHaveAttribute(
      "src",
      "/images/mitti/01_kolam_mug_indigo.jpg",
    );
    expect(mug?.querySelector("[data-slot=badge]")).toHaveTextContent("2");
    expect(mug).toHaveTextContent("Kolam Mug, Indigo, quantity 2");
    expect(mug).toHaveTextContent("₹1,200 each");
    expect(mug).toHaveTextContent("₹2,400");
  });

  it("shows the subtotal, shipping, total and the GST in it", () => {
    show({ defaultCoupon: "first10" });
    expect(sum("Subtotal")).toHaveTextContent("₹7,450");
    expect(sum("Shipping")).toHaveTextContent("Free");
    expect(total()).toHaveTextContent("Total ₹6,705");
    expect(screen.getByText("Includes ₹718 GST")).toBeVisible();
  });

  it("takes FIRST10 off with a chip and a line in the success colour", async () => {
    show();
    await apply("first10");
    expect(screen.getByRole("button", { name: "Remove FIRST10" })).toBeVisible();
    expect(sum("Discount (FIRST10)")).toHaveTextContent("−₹745");
    expect(sum("Discount (FIRST10)")).toHaveClass("text-success-text");
    expect(code()).toHaveValue("");
    expect(screen.getByText("FIRST10 applied.")).toHaveAttribute("role", "status");
    // The total is a live region, so its new amount is read out.
    expect(total()).toHaveAttribute("role", "status");
    expect(pay()).toHaveTextContent("Pay ₹6,705");
  });

  it("refuses an unknown code and an empty one, and goes back to the field", async () => {
    show();
    await apply("SAVE50");
    expect(code()).toHaveAccessibleDescription("That code isn’t valid. Check it and try again.");
    expect(code()).toBeInvalid();
    expect(code()).toHaveFocus();
    expect(total()).toHaveTextContent("₹7,450");
    await userEvent.clear(code());
    expect(code()).not.toBeInvalid();
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(code()).toHaveAccessibleDescription("Enter a coupon code.");
  });

  it("gives the discount back with the chip's button, and keeps focus in the form", async () => {
    show({ defaultCoupon: "FIRST10" });
    await userEvent.click(screen.getByRole("button", { name: "Remove FIRST10" }));
    expect(screen.queryByText("Discount (FIRST10)")).not.toBeInTheDocument();
    expect(total()).toHaveTextContent("₹7,450");
    expect(pay()).toHaveTextContent("Pay ₹7,450");
    expect(code()).toHaveFocus();
    expect(screen.getByText("FIRST10 removed.")).toHaveAttribute("role", "status");
  });

  it("applies a coupon with Enter, without sending the order", async () => {
    show();
    await userEvent.type(code(), "FIRST10{Enter}");
    expect(sum("Discount (FIRST10)")).toBeVisible();
    expect(screen.queryByText("Enter your full name.")).not.toBeInTheDocument();
  });

  it("keeps the button's amount at the total as the cart, coupon and delivery change", async () => {
    show();
    const same = (amount: string) => {
      expect(total()).toHaveTextContent(amount);
      expect(pay()).toHaveTextContent(`Pay ${amount}`);
    };
    same("₹7,450");
    await apply("FIRST10");
    same("₹6,705");
    await userEvent.click(screen.getByRole("radio", { name: /Express/ }));
    same("₹6,955");
    // Another tab changes the cart.
    const newValue = JSON.stringify([{ id: "kolam-mug-indigo", quantity: 1 }]);
    act(() => {
      localStorage.setItem(cartKey, newValue);
      window.dispatchEvent(new StorageEvent("storage", { key: cartKey, newValue }));
    });
    same("₹1,330");
  });

  it("charges the sample fee for Standard under ₹2,000 after the discount", async () => {
    show({
      initialItems: [
        { id: "kolam-mug-indigo", quantity: 1 },
        { id: "clay-diya-pair", quantity: 1 },
      ],
    });
    // ₹2,650, and ₹2,385 with the coupon: still free.
    await apply("FIRST10");
    expect(sum("Shipping")).toHaveTextContent("Free");
    act(() => {
      const newValue = JSON.stringify([{ id: "terracotta-planter-medium", quantity: 1 }]);
      localStorage.setItem(cartKey, newValue);
      window.dispatchEvent(new StorageEvent("storage", { key: cartKey, newValue }));
    });
    expect(sum("Shipping")).toHaveTextContent("₹99");
    expect(screen.getByRole("radio", { name: /Standard/ })).toHaveAccessibleName("Standard ₹99");
    expect(pay()).toHaveTextContent("Pay ₹1,764");
  });

  it("ends with the promise about cards", () => {
    show();
    expect(
      within(summary()).getByText("Payments are encrypted. We never store your card."),
    ).toBeVisible();
  });

  it("writes amounts in tabular figures", () => {
    show({ defaultCoupon: "FIRST10" });
    for (const label of ["Subtotal", "Discount (FIRST10)", "Shipping"]) {
      expect(sum(label)).toHaveClass("tabular-nums");
    }
    expect(pay()).toHaveClass("tabular-nums");
  });
});
