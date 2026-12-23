import { MissingProduct } from "../../../../shared/product-page";
import { StoreShell } from "../../../components/store-shell";

export default function NotFound() {
  return (
    <StoreShell>
      <MissingProduct />
    </StoreShell>
  );
}
