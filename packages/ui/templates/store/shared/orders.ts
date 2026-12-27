import type { CheckoutOrder } from "../../../blocks/checkout-01/order";
import { sampleDelivery } from "../../../blocks/checkout-01/sample-data";
import type { ConfirmedOrder } from "../../../blocks/order-confirmation-01/order";
import { sampleOrder } from "../../../blocks/order-confirmation-01/sample-data";

/**
 * Orders placed in this sample. They live in the tab and go when it closes: a real shop keeps them
 * on its server, and `findOrder` asks it.
 */
const key = (id: string) => `store-order-${id}`;

/** Turns what the checkout hands over into an order, with the sample's fixed days. */
export function placeOrder(order: CheckoutOrder): ConfirmedOrder {
  const arrival =
    sampleDelivery.find(({ id }) => id === order.delivery)?.date ?? sampleOrder.arrival;
  const placed: ConfirmedOrder = {
    ...order,
    id: `MTI-${10_000 + Math.floor(Math.random() * 90_000)}`,
    date: sampleOrder.date,
    paidAt: sampleOrder.paidAt,
    arrival,
    steps: [
      { label: "Order placed", when: "Today, 10:42 AM" },
      { label: "Packed", when: order.delivery === "express" ? "Later today" : "By tomorrow" },
      { label: "Shipped", when: order.delivery === "express" ? "Tonight" : "Expected Tue" },
      { label: "Delivered", when: arrival },
    ],
    currentStep: 1,
  };
  try {
    window.sessionStorage.setItem(key(placed.id), JSON.stringify(placed));
  } catch {
    // Without storage the order page says it can't find it.
  }
  return placed;
}

/** An order placed in this tab. */
export function findOrder(id: string): ConfirmedOrder | undefined {
  try {
    const stored = window.sessionStorage.getItem(key(id));
    return stored ? (JSON.parse(stored) as ConfirmedOrder) : undefined;
  } catch {
    return undefined;
  }
}
