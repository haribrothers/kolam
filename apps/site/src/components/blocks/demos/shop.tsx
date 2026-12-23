"use client";

import { Checkout01 } from "@internal/ui/blocks/checkout-01";

/** The shop's pages by their preview addresses, so one leads to the next. */
const hrefs = {
  shopHref: "/preview/storefront-01",
  checkoutHref: "/preview/checkout-01",
  journalHref: "#journal",
  accountHref: "#account",
};

/** Without `onPay`, as `kolam add` installs it: it says that nothing is sent. */
export const CheckoutDemo = () => <Checkout01 {...hrefs} />;
