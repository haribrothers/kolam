import type { Metadata } from "next";
import { CheckoutPage } from "../../../shared/checkout-page";
import { StoreShell } from "../../components/store-shell";

export const metadata: Metadata = { title: "Checkout · Mitti" };

export default function Page() {
  return (
    <StoreShell>
      <CheckoutPage />
    </StoreShell>
  );
}
