"use client";

import { Storefront01 } from "../../../blocks/storefront-01/storefront-01";
import { useStore } from "./store-app";

/** The shop's front page. */
export function HomePage() {
  const { hrefs, productHref } = useStore();
  const { checkoutHref, ...links } = hrefs;
  return (
    <main>
      <Storefront01 {...links} cartHref={checkoutHref} productHref={productHref} />
    </main>
  );
}
