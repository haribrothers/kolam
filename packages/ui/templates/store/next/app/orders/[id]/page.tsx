import type { Metadata } from "next";
import { OrderPage } from "../../../../shared/order-page";
import { StoreShell } from "../../../components/store-shell";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  // An order is one person's, so search engines leave it out.
  return { title: `Order ${(await params).id} · Mitti`, robots: { index: false } };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  return (
    <StoreShell>
      <OrderPage id={id} />
    </StoreShell>
  );
}
