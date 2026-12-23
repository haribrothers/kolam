"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import type { ConfirmedOrder } from "../../../blocks/order-confirmation-01/order";
import { OrderConfirmation01 } from "../../../blocks/order-confirmation-01/order-confirmation-01";
import { sampleOrder } from "../../../blocks/order-confirmation-01/sample-data";
import { Skeleton, SkeletonRegion } from "../../../src/skeleton";
import { MissingPage } from "./missing-page";
import { findOrder } from "./orders";
import { useStore } from "./store-app";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** One order, by the id in its address. */
export function OrderPage({ id }: { id: string }) {
  const { hrefs } = useStore();
  // The sample order is known on the server too; one placed here is read from this tab.
  const sample = id === sampleOrder.id;
  const [placed, setPlaced] = useState<ConfirmedOrder | null>();
  useIsomorphicLayoutEffect(() => setPlaced(findOrder(id) ?? null), [id]);
  const order = sample ? sampleOrder : placed;
  if (order === null) {
    return (
      <MissingPage
        title="We can’t find that order"
        description="Check the number in your receipt, or go back to the shop."
      />
    );
  }
  if (!order) {
    return (
      <main className="min-h-svh bg-background p-4 sm:p-10">
        <SkeletonRegion label="Loading your order" className="flex flex-col gap-4">
          <Skeleton className="h-16" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </SkeletonRegion>
      </main>
    );
  }
  return (
    <main>
      {/* What was just bought leaves the cart; looking at the sample order leaves it alone. */}
      <OrderConfirmation01 key={id} {...hrefs} order={order} clearCart={!sample} />
    </main>
  );
}
