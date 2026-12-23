import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { productDetails, productIds } from "../../../../shared/catalog";
import { ProductPage } from "../../../../shared/product-page";
import { StoreShell } from "../../../components/store-shell";

interface Props {
  params: Promise<{ slug: string }>;
}

export const generateStaticParams = () => productIds.map((slug) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = productDetails((await params).slug);
  return product ? { title: `${product.name} · Mitti`, description: product.description } : {};
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  if (!productDetails(slug)) notFound();
  return (
    <StoreShell>
      <ProductPage id={slug} />
    </StoreShell>
  );
}
