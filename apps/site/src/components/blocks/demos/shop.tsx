"use client";

import { Checkout01 } from "@internal/ui/blocks/checkout-01";
import { OrderConfirmation01 } from "@internal/ui/blocks/order-confirmation-01";
import { ProductDetail01 } from "@internal/ui/blocks/product-detail-01";
import { Toaster, toast } from "@internal/ui/components/toast";

/** The shop's pages by their preview addresses, so one leads to the next. */
const hrefs = {
  shopHref: "/preview/storefront-01",
  checkoutHref: "/preview/checkout-01",
  journalHref: "#journal",
  accountHref: "#account",
};

/** Without `onPay`, as `kolam add` installs it: it says that nothing is sent. */
export const CheckoutDemo = () => <Checkout01 {...hrefs} />;

/** Both actions are the app's own, so the sample says where they would lead. */
export const OrderConfirmationDemo = () => (
  <>
    <OrderConfirmation01
      {...hrefs}
      onTrackOrder={(id) => toast({ title: `Sample only. Tracking for ${id} opens here.` })}
      onInvoiceDownload={(id) =>
        toast({ title: `Sample only. The invoice for ${id} downloads here.` })
      }
    />
    <Toaster />
  </>
);

/** In the gallery's sandboxed frame there is no cart to carry over, so it stays and says so. */
const openCheckout = () => {
  if (window.origin === "null") toast({ title: "Sample only. The checkout opens here." });
  else window.location.assign(hrefs.checkoutHref);
};

export const ProductDetailDemo = () => (
  <ProductDetail01 {...hrefs} reviewsHref="#reviews" onCheckout={openCheckout} />
);
