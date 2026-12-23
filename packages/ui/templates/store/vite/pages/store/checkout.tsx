import { CheckoutPage } from "../../../shared/checkout-page";
import { StoreShell } from "../../components/store-shell";

export default function StoreCheckout() {
  return (
    <StoreShell title="Checkout · Mitti">
      <CheckoutPage />
    </StoreShell>
  );
}
