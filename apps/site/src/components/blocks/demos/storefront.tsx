"use client";

import { Storefront01 } from "@internal/ui/blocks/storefront-01";
import { sampleCart, sampleSaved } from "@internal/ui/blocks/storefront-01/sample-data";
import { useEffect, useState } from "react";

/**
 * The sample shop, with four things in its cart. Its links lead to the previews of the shop's other
 * pages, which keep the same cart. `?state=loading`, `?state=error` and `?state=empty-cart` show
 * those states.
 */
export function StorefrontDemo() {
  const [state, setState] = useState<string | null>(null);
  useEffect(() => {
    setState(new URLSearchParams(window.location.search).get("state"));
  }, []);
  const empty = state === "empty-cart";
  return (
    <Storefront01
      // A cart is read once, so the empty one is a shop of its own, kept apart from the sample's.
      key={empty ? "empty" : "sample"}
      storageKey={empty ? "kolam-storefront-01-empty-cart" : undefined}
      initialItems={empty ? [] : sampleCart}
      initialSaved={sampleSaved}
      loading={state === "loading"}
      error={state === "error"}
      onRetry={() => setState(null)}
      shopHref="/preview/storefront-01"
      productHref="/preview/product-detail-01"
      cartHref="/preview/checkout-01"
      accountHref="#account"
      journalHref="#journal"
    />
  );
}
