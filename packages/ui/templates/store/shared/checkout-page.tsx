"use client";

import { Checkout01 } from "../../../blocks/checkout-01/checkout-01";
import { placeOrder } from "./orders";
import { useStore } from "./store-app";

/** The checkout. Paying makes a sample order and opens it. */
export function CheckoutPage() {
  const { hrefs, open } = useStore();
  return (
    <main>
      <Checkout01
        {...hrefs}
        initialItems={[]}
        // Send the order to your server and take the payment here.
        onPay={(order) => open(`/orders/${placeOrder(order).id}`)}
      />
    </main>
  );
}
