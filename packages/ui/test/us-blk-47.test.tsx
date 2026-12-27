import { primitiveNames } from "@internal/testing";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  OrderConfirmation01,
  type OrderConfirmation01Props,
} from "../blocks/order-confirmation-01/order-confirmation-01";
import { sampleOrder } from "../blocks/order-confirmation-01/sample-data";
import { PrimitivesProvider } from "../src/primitives";
import { expectUsesMatchImports } from "./blocks";

const cartKey = "kolam-storefront-01-cart";
beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe.each(primitiveNames)("US-BLK-47 Order confirmation (%s)", (name) => {
  const page = (props: OrderConfirmation01Props) => (
    <PrimitivesProvider value={name}>
      <OrderConfirmation01 {...props} />
    </PrimitivesProvider>
  );
  const show = (props: OrderConfirmation01Props = {}) => render(page(props));
  const region = (label: string) => screen.getByRole("region", { name: label });
  const sum = (label: string) => within(region("Your order")).getByText(label).nextElementSibling;

  it("thanks the shopper by first name, with the order's number and day", () => {
    show();
    expect(screen.getByText("Order MTI-20481 · Nov 30, 2026")).toBeVisible();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Thank you, Meera. Your order is confirmed.",
      }),
    ).toBeVisible();
  });

  it("says where the receipt went and what happens next", () => {
    const next =
      "The makers are packing your order now, and we’ll message you on WhatsApp when it ships.";
    const { rerender } = show();
    expect(screen.getByText(`We’ve sent the receipt to meera@kolam.dev. ${next}`)).toBeVisible();
    rerender(page({ order: { ...sampleOrder, email: undefined } }));
    expect(screen.getByText(next)).toBeVisible();
  });

  it("tracks the order as a list that says each step's state in words", () => {
    show();
    const tracker = within(region("Arriving Thu, 3 Dec"));
    const steps = tracker.getAllByRole("listitem");
    expect(
      steps.map((step) => step.querySelector("[data-slot=stepper-title]")?.textContent),
    ).toEqual(["Order placed, completed", "Packed", "Shipped", "Delivered"]);
    expect(
      steps.map((step) => step.querySelector("[data-slot=stepper-description]")?.textContent),
    ).toEqual(["Today, 10:42 AM", "By tomorrow", "Expected Tue", "Thu, 3 Dec"]);
    expect(steps[1]).toHaveAttribute("aria-current", "step");
    expect(
      tracker.getByRole("list", {
        name: "Delivery progress: now at Packed; still to come: Shipped, Delivered",
      }),
    ).toBeVisible();
    // It only tells: nothing in it can be pressed.
    expect(tracker.queryAllByRole("button")).toHaveLength(0);
  });

  it("says that an order has arrived", () => {
    show({ order: { ...sampleOrder, currentStep: 4 } });
    const tracker = within(region("Arrived Thu, 3 Dec"));
    expect(tracker.getAllByText(/, completed/)).toHaveLength(4);
    expect(tracker.getByRole("list", { name: "Delivery progress: delivered" })).toBeVisible();
  });

  it("tracks the order through the app, and has no button without it", async () => {
    const onTrackOrder = vi.fn();
    const { rerender } = show({ onTrackOrder });
    await userEvent.click(screen.getByRole("button", { name: "Track order" }));
    expect(onTrackOrder).toHaveBeenCalledExactlyOnceWith("MTI-20481");
    rerender(page({}));
    expect(screen.queryByRole("button", { name: "Track order" })).not.toBeInTheDocument();
  });

  it("shows the address it goes to", () => {
    show();
    const card = within(region("Delivery address"));
    for (const line of [
      "Meera Iyer",
      "14, 2nd Cross, Indiranagar",
      "Bengaluru, Karnataka 560038",
      "+91 98400 00000",
    ]) {
      expect(card.getByText(line)).toBeVisible();
    }
  });

  it("shows how it was paid and delivered", () => {
    const { rerender } = show();
    const card = within(region("Payment"));
    expect(card.getByText("UPI · meera@okbank")).toBeVisible();
    expect(card.getByText("Paid ₹6,705 on Nov 30, 10:42 AM")).toBeVisible();
    expect(card.getByText("Standard delivery, free")).toBeVisible();
    const totals = { ...sampleOrder.totals, shipping: 250, total: 6955 };
    rerender(page({ order: { ...sampleOrder, delivery: "express", totals } }));
    expect(card.getByText("Express delivery, ₹250")).toBeVisible();
  });

  it("doesn't say that cash on delivery is paid", () => {
    show({ order: { ...sampleOrder, payment: "cod", paidWith: undefined } });
    expect(within(region("Payment")).getByText("Cash on delivery")).toBeVisible();
    expect(screen.getByText("₹6,705 to pay when it arrives")).toBeVisible();
    expect(sum("Total to pay")).toHaveTextContent("₹6,705");
    expect(
      screen.getByText("You’ll earn 67 Mitti points when you pay for this order."),
    ).toBeVisible();
  });

  it("lists what was bought, with photos and quantities", () => {
    show();
    const rows = within(screen.getByRole("list", { name: "Items" })).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      "Kolam Mug, IndigoQty 2₹2,400",
      "Stoneware Bowl Set of 4Qty 1₹3,600",
      "Clay Diya PairQty 1₹1,450",
    ]);
    expect(rows[0]?.querySelector("img")).toHaveAttribute(
      "src",
      "/images/mitti/01_kolam_mug_indigo.jpg",
    );
  });

  it("adds up to the total paid", () => {
    show();
    expect(sum("Subtotal")).toHaveTextContent("₹7,450");
    expect(sum("Discount (FIRST10)")).toHaveTextContent("−₹745");
    expect(sum("Shipping")).toHaveTextContent("Free");
    expect(sum("Total paid")).toHaveTextContent("₹6,705");
    expect(sum("Total paid")).toHaveClass("tabular-nums");
  });

  it("gives a point for each full ₹100 paid", () => {
    const { rerender } = show();
    expect(
      screen.getByText("You earned 67 Mitti points on this order. Use them on your next one."),
    ).toBeVisible();
    const paid = (total: number) => ({
      order: { ...sampleOrder, totals: { ...sampleOrder.totals, total } },
    });
    rerender(page(paid(199)));
    expect(screen.getByText(/You earned 1 Mitti point on/)).toBeVisible();
    rerender(page(paid(99)));
    expect(screen.queryByText(/Mitti point/)).not.toBeInTheDocument();
  });

  it("empties the cart as it opens, unless it is an older order", () => {
    const cart = JSON.stringify([{ id: "kolam-mug-indigo", quantity: 2 }]);
    localStorage.setItem(cartKey, cart);
    const { unmount } = show();
    expect(screen.getByRole("link", { name: "Cart, 0 items" })).toBeVisible();
    expect(localStorage.getItem(cartKey)).toBe("[]");
    unmount();
    localStorage.setItem(cartKey, cart);
    show({ clearCart: false });
    expect(screen.getByRole("link", { name: "Cart, 2 items" })).toBeVisible();
    expect(localStorage.getItem(cartKey)).toBe(cart);
  });

  it("leads back to the shop, and gives the invoice through the app", async () => {
    const onInvoiceDownload = vi.fn();
    const { rerender } = show({ onInvoiceDownload, shopHref: "/shop" });
    expect(screen.getByRole("link", { name: "Continue shopping" })).toHaveAttribute(
      "href",
      "/shop",
    );
    await userEvent.click(screen.getByRole("button", { name: "Download invoice" }));
    expect(onInvoiceDownload).toHaveBeenCalledExactlyOnceWith("MTI-20481");
    rerender(page({}));
    expect(screen.queryByRole("button", { name: "Download invoice" })).not.toBeInTheDocument();
  });

  it("announces the confirmation once, when its mark is drawn", async () => {
    show();
    await waitFor(() => expect(screen.getAllByText("Order confirmed")).toHaveLength(1), {
      timeout: 3000,
    });
    expect(screen.getByText("Order confirmed")).toHaveAttribute("aria-live", "polite");
  });

  it("keeps nothing about the shopper in the browser", () => {
    show();
    expect(Object.keys(localStorage)).toEqual([cartKey]);
    expect(sessionStorage).toHaveLength(0);
  });

  it("is written on the server too", () => {
    expect(renderToString(page({}))).toContain("Your order is confirmed.");
  });

  it("has no accessibility problems", async () => {
    const { container } = show({ onTrackOrder: vi.fn(), onInvoiceDownload: vi.fn() });
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-BLK-47 Order confirmation, as an item", () => {
  it("lists what its files use", () =>
    expectUsesMatchImports(
      "order-confirmation-01",
      ["order-confirmation-01.tsx", "order.ts", "sample-data.ts"],
      [],
    ));
});
