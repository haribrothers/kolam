import { primitiveNames } from "@internal/testing";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Checkout01, type Checkout01Props } from "../blocks/checkout-01/checkout-01";
import { type CheckoutOrder, checkAddress } from "../blocks/checkout-01/order";
import { sampleAddress } from "../blocks/checkout-01/sample-data";
import { PrimitivesProvider } from "../src/primitives";
import { expectUsesMatchImports } from "./blocks";

beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe("US-BLK-45 the address's rules", () => {
  it("needs 10 digits after +91 and a PIN code of 6", () => {
    expect(checkAddress(sampleAddress)).toEqual({});
    expect(checkAddress({ ...sampleAddress, phone: "+91984000000" })).toEqual({
      phone: "Enter a 10-digit phone number.",
    });
    for (const pin of ["", "56003", "56003a"]) {
      expect(checkAddress({ ...sampleAddress, pin })).toEqual({ pin: "Enter a 6-digit PIN code." });
    }
  });
});

describe.each(primitiveNames)("US-BLK-45 Checkout details, delivery and payment (%s)", (name) => {
  const show = (props: Checkout01Props = {}) =>
    render(
      <PrimitivesProvider value={name}>
        <Checkout01 {...props} />
      </PrimitivesProvider>,
    );
  const field = (label: string) => screen.getByLabelText(label);
  const pay = () => screen.getByRole("button", { name: /^Pay/ });
  const steps = () =>
    within(screen.getByRole("list", { name: "Checkout progress" })).getAllByRole("listitem");
  const fill = async () => {
    await userEvent.type(field("Full name"), "Meera Iyer");
    await userEvent.type(field("Phone"), "9840000000");
    await userEvent.type(field("Address"), "14, 2nd Cross, Indiranagar");
    await userEvent.type(field("City"), "Bengaluru");
    await userEvent.type(field("PIN code"), "560038");
  };

  it("shows Cart done, Details current and Payment next", () => {
    show();
    expect(steps().map((step) => step.textContent)).toEqual([
      expect.stringContaining("Cart, completed"),
      expect.stringContaining("Details"),
      expect.stringContaining("Payment"),
    ]);
    expect(steps()[1]).toHaveAttribute("aria-current", "step");
    expect(steps()[2]).not.toHaveAttribute("aria-current");
  });

  it("shows six labelled address fields, with Karnataka chosen, that a browser can fill in", () => {
    show();
    for (const [label, autocomplete] of [
      ["Full name", "name"],
      ["Phone", "tel-national"],
      ["Address", "street-address"],
      ["City", "address-level2"],
      ["PIN code", "postal-code"],
    ] as const) {
      expect(screen.getByText(label, { selector: "label" })).toBeVisible();
      expect(field(label)).toHaveAttribute("autocomplete", autocomplete);
    }
    expect(screen.getByText("State", { selector: "label" })).toBeVisible();
    expect(screen.getByRole("combobox", { name: "State" })).toHaveTextContent("Karnataka");
    expect(document.querySelector("[autocomplete=address-level1]")).toHaveValue("Karnataka");
    expect(field("PIN code")).toHaveAttribute("inputmode", "numeric");
  });

  it("moves on to Payment once the address is right", async () => {
    show();
    await fill();
    expect(steps()[1]).toHaveTextContent("Details, completed");
    expect(steps()[2]).toHaveAttribute("aria-current", "step");
  });

  it("adds ₹250 for Express, in the shipping and on the button", async () => {
    show({ defaultCoupon: "FIRST10" });
    expect(pay()).toHaveTextContent("Pay ₹6,705");
    const express = screen.getByRole("radio", { name: /Express/ });
    expect(express).toHaveAccessibleName("Express ₹250");
    expect(express).toHaveAccessibleDescription("1–2 days · Tue, 1 Dec");
    await userEvent.click(express);
    expect(screen.getByText("Shipping").nextElementSibling).toHaveTextContent("₹250");
    expect(pay()).toHaveTextContent("Pay ₹6,955");
  });

  it("says what happens next for each way to pay", async () => {
    show();
    const upi =
      "You’ll get a request on your UPI app after you tap Pay. Approve it within 5 minutes.";
    expect(screen.getByRole("radio", { name: "UPI" })).toBeChecked();
    expect(screen.getByText(upi)).toBeVisible();
    await userEvent.click(screen.getByRole("radio", { name: "Cash on delivery" }));
    expect(screen.getByText("Pay ₹7,450 in cash when your order arrives.")).toBeVisible();
    expect(screen.queryByText(upi)).not.toBeInTheDocument();
  });

  it("shows sample card fields that a form never sends, or your provider's own", async () => {
    const { unmount } = show();
    await userEvent.click(screen.getByRole("radio", { name: "Card" }));
    for (const label of ["Card number", "Expiry date", "Security code"]) {
      expect(field(label)).toBeVisible();
      expect(field(label)).not.toHaveAttribute("name");
    }
    unmount();
    show({ cardFieldsSlot: <p>Hosted fields</p> });
    await userEvent.click(screen.getByRole("radio", { name: "Card" }));
    expect(screen.getByText("Hosted fields")).toBeVisible();
    expect(screen.queryByLabelText("Card number")).not.toBeInTheDocument();
  });

  it("shows an error on each empty field and goes to the first", async () => {
    const onPay = vi.fn();
    show({ onPay });
    await userEvent.click(pay());
    const errors = {
      "Full name": "Enter your full name.",
      Phone: "Enter your phone number.",
      Address: "Enter your house number and street.",
      City: "Enter your city.",
      "PIN code": "Enter a 6-digit PIN code.",
    };
    for (const [label, error] of Object.entries(errors)) {
      expect(field(label)).toHaveAccessibleDescription(expect.stringContaining(error));
      expect(field(label)).toBeInvalid();
    }
    expect(field("Full name")).toHaveFocus();
    expect(screen.getByRole("alert")).toHaveTextContent("5 details need a fix before you can pay.");
    await userEvent.type(field("Full name"), "Meera Iyer");
    expect(screen.getByRole("alert")).toHaveTextContent("4 details need a fix");
    await userEvent.click(pay());
    expect(field("Phone")).toHaveFocus();
    expect(onPay).not.toHaveBeenCalled();
  });

  it("hands the order to onPay and waits for it", async () => {
    let answer = () => {};
    const onPay = vi.fn<(order: CheckoutOrder) => Promise<void>>(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );
    show({ onPay, defaultCoupon: "FIRST10" });
    expect(screen.queryByText("Sample only. No payment is taken.")).not.toBeInTheDocument();
    await fill();
    await userEvent.click(pay());
    expect(onPay).toHaveBeenCalledOnce();
    expect(onPay.mock.calls[0]?.[0]).toMatchObject({
      address: sampleAddress,
      delivery: "standard",
      payment: "upi",
      coupon: "FIRST10",
      items: [
        { id: "kolam-mug-indigo", name: "Kolam Mug, Indigo", price: 1200, quantity: 2 },
        { id: "stoneware-bowl-set-of-4", quantity: 1 },
        { id: "clay-diya-pair", quantity: 1 },
      ],
      totals: { subtotal: 7450, discount: 745, shipping: 0, total: 6705, gst: 718 },
    });
    expect(pay()).toHaveAttribute("aria-busy", "true");
    await userEvent.click(pay());
    expect(onPay).toHaveBeenCalledOnce();
    await act(async () => answer());
    expect(pay()).not.toHaveAttribute("aria-busy", "true");
  });

  it("says so when the payment fails, and keeps the details", async () => {
    show({ onPay: () => Promise.reject(new Error("declined")), defaultAddress: sampleAddress });
    await userEvent.click(pay());
    await waitFor(() =>
      expect(
        screen.getByText("Your order didn’t go through").closest("[role=alert]"),
      ).toBeVisible(),
    );
    expect(field("Full name")).toHaveValue("Meera Iyer");
  });

  it("says it is a sample without onPay, and sends nothing", async () => {
    show({ defaultAddress: sampleAddress });
    expect(screen.getByText("Sample only. No payment is taken.")).toBeVisible();
    await userEvent.click(pay());
    expect((await screen.findAllByText("Sample only. Nothing was sent."))[0]).toBeVisible();
    expect(pay()).toBeEnabled();
  });

  it("keeps nothing about the person on the device", async () => {
    show({ onPay: vi.fn() });
    await fill();
    await userEvent.click(pay());
    const kept = JSON.stringify({ ...localStorage, ...sessionStorage });
    for (const word of ["Meera", "9840000000", "Indiranagar", "560038"]) {
      expect(kept).not.toContain(word);
    }
  });

  it("offers the shop when the cart is empty", () => {
    show({ initialItems: [], shopHref: "/shop" });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Your cart is empty");
    expect(screen.getByRole("link", { name: "Browse the shop" })).toHaveAttribute("href", "/shop");
    expect(screen.queryByRole("button", { name: /^Pay/ })).not.toBeInTheDocument();
  });

  it("has no accessibility violations, at rest and with errors", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
    await userEvent.click(pay());
    await userEvent.click(screen.getByRole("radio", { name: "Card" }));
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-BLK-45 checkout-01 as a registry block", () => {
  it("uses every component it imports and nothing else", () =>
    expectUsesMatchImports(
      "checkout-01",
      [
        "checkout-01.tsx",
        "address-form.tsx",
        "card-fields.tsx",
        "order-summary.tsx",
        "order.ts",
        "sample-data.ts",
      ],
      [],
    ));
});
