import { useParams } from "react-router";
import { OrderPage } from "../../../shared/order-page";
import { StoreShell } from "../../components/store-shell";

export default function StoreOrder() {
  const { id = "" } = useParams();
  return (
    <StoreShell title={`Order ${id} · Mitti`}>
      <OrderPage id={id} />
    </StoreShell>
  );
}
