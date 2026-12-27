"use client";

import { useId, useState } from "react";
import { MittiCartProvider, useMittiCart } from "../../lib/mitti-store/cart";
import { rupees } from "../../lib/mitti-store/format";
import { MittiHeader, mittiLinks } from "../../lib/mitti-store/mitti-header";
import { productById } from "../../lib/mitti-store/products";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../../src/accordion";
import { Breadcrumb } from "../../src/breadcrumb";
import { Button } from "../../src/button";
import { NumberField } from "../../src/number-field";
import { RadioGroup, RadioGroupItem } from "../../src/radio-group";
import { Rating } from "../../src/rating";
import { Toaster, toast } from "../../src/toast";
import { Delivery } from "./delivery";
import { Gallery } from "./gallery";
import { type ProductDetails, type ProductGlaze, sampleProduct } from "./sample-data";

export interface ProductDetail01Props {
  /** Without it the page shows its sample. */
  product?: ProductDetails;
  /** The day it arrives, as text from your server. */
  arrival?: string;
  /** The PIN code it is delivered to at first. */
  defaultPin?: string;
  /** Called with a new PIN code: look up the day it arrives there and pass it as `arrival`. */
  onPinChange?: (pin: string) => void;
  /** Opens the checkout, from "Buy now" and the toast. Without it the page goes to `checkoutHref`. */
  onCheckout?: () => void;
  /** Where "214 reviews" leads. Without it, it is plain text. */
  reviewsHref?: string;
  /** Leave the page's own `Toaster` out when the app has one. */
  toaster?: boolean;
  /** Where the cart is kept in `localStorage`. The shop's pages share one. */
  storageKey?: string;
  /** The shop's page: the logo, the links, the search and the path lead there. */
  shopHref?: string;
  journalHref?: string;
  accountHref?: string;
  checkoutHref?: string;
  className?: string;
}

/** The most of one product that goes into the cart at a time. */
const most = 10;

/**
 * A product's page: its photos, what it costs, the glaze and how many, "Add to cart" and "Buy
 * now", when it arrives and what else there is to know.
 */
export function ProductDetail01({
  storageKey,
  shopHref = "/",
  journalHref = "/journal",
  accountHref = "/account",
  checkoutHref = "/checkout",
  toaster = true,
  className,
  ...props
}: ProductDetail01Props) {
  return (
    <MittiCartProvider storageKey={storageKey}>
      <div
        data-slot="product-detail-01"
        className={`min-h-(--shell-height,100svh) bg-background text-foreground ${className ?? ""}`}
      >
        <MittiHeader
          homeHref={shopHref}
          links={mittiLinks(shopHref, journalHref)}
          searchHref={shopHref}
          accountHref={accountHref}
          cartHref={checkoutHref}
        />
        <Details {...props} shopHref={shopHref} checkoutHref={checkoutHref} />
      </div>
      {toaster ? <Toaster /> : null}
    </MittiCartProvider>
  );
}

function Details({
  product = sampleProduct,
  arrival = "Thu, 3 Dec",
  defaultPin = "560025",
  onPinChange,
  onCheckout,
  reviewsHref,
  shopHref,
  checkoutHref,
}: Omit<ProductDetail01Props, "shopHref" | "checkoutHref"> & {
  shopHref: string;
  checkoutHref: string;
}) {
  const { add } = useMittiCart();
  const [glaze, setGlaze] = useState(product.glazes[0]);
  const [quantity, setQuantity] = useState<number | null>(1);

  // The cart is saved as it changes, so it is there when the checkout opens.
  const openCheckout = onCheckout ?? (() => window.location.assign(checkoutHref));
  // A glaze that is a product of its own goes into the cart under its own name.
  const picked = (glaze?.productId && productById(glaze.productId)) || product;
  // Cleared, the field means one.
  const addToCart = () => add(glaze?.productId ?? product.id, quantity ?? 1);

  return (
    <div className="mx-auto grid max-w-360 items-start gap-6 px-4 pt-5 pb-12 sm:px-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-12 lg:px-10">
      <div className="min-w-0 lg:sticky lg:top-5">
        <Gallery name={product.name} photos={product.photos} />
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <div>
          <Breadcrumb
            items={[
              { label: "Shop", href: shopHref },
              ...product.path.map(({ label, category }) => ({
                label,
                href: category
                  ? `${shopHref}${shopHref.includes("?") ? "&" : "?"}category=${category}`
                  : undefined,
              })),
            ]}
          />
          <h1 className="mt-3 text-balance font-semibold text-2xl tracking-tight sm:text-3xl">
            {product.name}
          </h1>
          <Score product={product} href={reviewsHref} />
        </div>
        <p className="flex flex-wrap items-baseline gap-x-2.5">
          <span className="font-semibold text-2xl tabular-nums tracking-tight">
            {rupees(product.price)}
          </span>{" "}
          <span className="text-muted-foreground text-sm">Inclusive of all taxes</span>
        </p>
        <p className="max-w-prose text-pretty text-base leading-relaxed">
          <bdi>{product.description}</bdi>
        </p>
        {glaze ? <Glazes glazes={product.glazes} picked={glaze} onPick={setGlaze} /> : null}
        <div className="grid grid-cols-[var(--quantity)_minmax(0,1fr)] gap-2.5 [--quantity:7.5rem] sm:grid-cols-[var(--quantity)_minmax(0,1fr)_minmax(0,1fr)] pointer-coarse:[--quantity:9rem]">
          <NumberField
            aria-label="Quantity"
            size="lg"
            min={1}
            max={most}
            value={quantity ?? undefined}
            onValueChange={setQuantity}
            // Less, how many, more: the field's own order has both buttons at the end.
            className="[&_[role=group]]:px-1.5 [&_button:not(:hover)]:bg-transparent [&_button:last-of-type]:order-3 [&_input]:order-2 [&_input]:ps-0! [&_input]:text-center"
          />
          <Button
            size="lg"
            onClick={() => {
              addToCart();
              toast({
                variant: "success",
                title: `Added ${picked.name} to cart`,
                action: { label: "View cart", onClick: openCheckout },
                duration: 8000,
              });
            }}
          >
            Add to cart
          </Button>
          <Button
            size="lg"
            // The accent colours set the shortest way apart from the cart.
            className="max-sm:col-span-full [--primary-foreground:var(--accent-foreground)] [--primary-hover:var(--accent-hover)] [--primary:var(--accent)]"
            onClick={() => {
              addToCart();
              openCheckout();
            }}
          >
            Buy now
          </Button>
        </div>
        <Delivery arrival={arrival} defaultPin={defaultPin} onPinChange={onPinChange} />
        <section>
          <h2 className="sr-only">Details</h2>
          <Accordion
            type="multiple"
            defaultValue={product.sections.slice(0, 1).map(({ id }) => id)}
            className="border-border border-t"
          >
            {product.sections.map(({ id, title, text }) => (
              <AccordionItem key={id} value={id}>
                <AccordionTrigger>{title}</AccordionTrigger>
                <AccordionContent className="max-w-prose text-pretty leading-relaxed">
                  <bdi>{text}</bdi>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      </div>
    </div>
  );
}

function Score({ product, href }: { product: ProductDetails; href: string | undefined }) {
  const reviews = `${product.reviews} ${product.reviews === 1 ? "review" : "reviews"}`;
  return (
    <div className="mt-1.5 flex items-center gap-2 text-muted-foreground text-sm tabular-nums">
      {/* The stars round to whole ones, so the number beside them is the one that is read. */}
      <span aria-hidden="true" className="flex">
        <Rating readOnly size="sm" value={product.rating} className="[&>*]:size-4!" />
      </span>
      <p dir="ltr">
        <span className="sr-only">Rated </span>
        {product.rating}
        <span className="sr-only"> out of 5</span>
        {" · "}
        {href ? (
          <a
            href={href}
            className="rounded-badge underline underline-offset-4 outline-none hover:text-foreground focus-visible:shadow-focus-ring pointer-coarse:inline-block pointer-coarse:py-3"
          >
            {reviews}
          </a>
        ) : (
          reviews
        )}
      </p>
    </div>
  );
}

function Glazes({
  glazes,
  picked,
  onPick,
}: {
  glazes: ProductGlaze[];
  picked: ProductGlaze;
  onPick: (glaze: ProductGlaze) => void;
}) {
  const id = useId();
  return (
    <div>
      <p className="text-sm">
        <span id={id} className="font-medium">
          Glaze:
        </span>{" "}
        <span className="text-muted-foreground">{picked.name}</span>
      </p>
      <RadioGroup
        aria-labelledby={id}
        orientation="horizontal"
        className="mt-2.5 gap-3! pointer-coarse:gap-4!"
        value={picked.id}
        onValueChange={(value) => {
          const next = glazes.find((glaze) => glaze.id === value);
          if (next) onPick(next);
        }}
      >
        {glazes.map((glaze) => (
          <RadioGroupItem
            key={glaze.id}
            value={glaze.id}
            aria-label={glaze.name}
            style={{ "--swatch": glaze.color } as React.CSSProperties}
            // The colour itself, ringed when it is picked instead of dotted.
            className="mt-0! size-8! border-foreground/15! bg-(--swatch)! ring-primary ring-offset-background aria-checked:ring-[1.5px] aria-checked:ring-offset-2 aria-checked:focus-visible:ring-0 aria-checked:focus-visible:ring-offset-0 [&>*]:hidden"
          />
        ))}
      </RadioGroup>
    </div>
  );
}
