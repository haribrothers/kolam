import { useParams } from "react-router";
import { productDetails } from "../../../shared/catalog";
import { ProductPage } from "../../../shared/product-page";
import { StoreShell } from "../../components/store-shell";

export default function StoreProduct() {
  const { slug = "" } = useParams();
  return (
    <StoreShell title={`${productDetails(slug)?.name ?? "Not found"} · Mitti`}>
      <ProductPage id={slug} />
    </StoreShell>
  );
}
