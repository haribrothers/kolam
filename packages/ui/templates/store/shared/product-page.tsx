"use client";

import { ProductDetail01 } from "../../../blocks/product-detail-01/product-detail-01";
import { productDetails } from "./catalog";
import { MissingPage } from "./missing-page";
import { useStore } from "./store-app";

/** One product, by the id in its address. */
export function ProductPage({ id }: { id: string }) {
  const { hrefs, open } = useStore();
  const product = productDetails(id);
  if (!product) return <MissingProduct />;
  return (
    <main>
      {/* The key starts each product's page afresh: its first photo, one of it. */}
      <ProductDetail01 key={id} {...hrefs} product={product} onCheckout={() => open("/checkout")} />
    </main>
  );
}

export function MissingProduct() {
  return (
    <MissingPage
      title="We don’t have that product"
      description="It may have sold out for good, or its address has a typo."
    />
  );
}
