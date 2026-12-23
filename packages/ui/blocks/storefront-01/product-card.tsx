"use client";

import { useMittiCart } from "../../lib/mitti-store/cart";
import { rupees } from "../../lib/mitti-store/format";
import type { Product } from "../../lib/mitti-store/products";
import { AspectRatio } from "../../src/aspect-ratio";
import { Badge } from "../../src/badge";
import { Button } from "../../src/button";
import { Icon } from "../../src/icon";
import { Skeleton } from "../../src/skeleton";
import { Toggle } from "../../src/toggle";

/** Square on phones, 4:3 from 640 px up. */
export const photoShape = "rounded-card bg-muted max-sm:aspect-square!";

/**
 * A product: the whole card leads to its page, and the heart and "Add to cart" sit on top of that.
 * With a mouse "Add to cart" shows over the photo on hover and focus; on a touch screen it is
 * always there, under the price.
 */
export function ProductCard({
  product,
  href,
  eager,
  onAdd,
}: {
  product: Product;
  href: string;
  /** Loads the photo at once: the first row is on screen from the start. */
  eager: boolean;
  onAdd: (product: Product) => void;
}) {
  const { saved, toggleSaved } = useMittiCart();
  const { id, name, price, rating, reviews, isNew, photo, width, height } = product;
  return (
    <article
      data-slot="product-card"
      data-product={id}
      className="group relative grid h-full content-start gap-y-2 pointer-coarse:grid-rows-[auto_auto_auto_1fr] max-sm:scroll-mb-40"
    >
      <div className="relative col-start-1 row-start-1">
        <AspectRatio ratio={4 / 3} className={photoShape}>
          {/* The name beside it says what it is. A plain image works in every framework. */}
          <img
            src={photo}
            alt=""
            width={width}
            height={height}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            className="motion-safe:transition-[scale] motion-safe:duration-(--duration-slow) motion-safe:ease-standard motion-safe:group-hover:scale-[1.03]"
          />
        </AspectRatio>
        {isNew ? (
          <Badge variant="secondary" className="absolute start-2.5 top-2.5 bg-background">
            New
          </Badge>
        ) : null}
      </div>
      <div className="col-start-1 row-start-2 flex flex-col gap-x-3 gap-y-0.5 sm:flex-row sm:justify-between">
        <h2 className="min-w-0 font-medium text-foreground text-sm">
          <a
            href={href}
            // The link's area is the card's, and so is its focus ring.
            className="line-clamp-2 outline-none after:absolute after:inset-0 after:rounded-card focus-visible:after:shadow-focus-ring"
          >
            {name}
          </a>
        </h2>
        <p className="font-semibold text-foreground text-sm tabular-nums">{rupees(price)}</p>
      </div>
      <p className="col-start-1 row-start-3 -mt-1.5 flex items-center gap-1 text-muted-foreground text-xs tabular-nums max-sm:hidden">
        <Icon name="star" size={12} className="fill-chart-4 text-chart-4" />
        <bdi aria-hidden="true">
          {rating.toFixed(1)} ({reviews})
        </bdi>
        <span className="sr-only">
          Rated {rating.toFixed(1)} out of 5 by {reviews} people
        </span>
      </p>
      <Toggle
        aria-label={`Save ${name}`}
        pressed={saved.includes(id)}
        onPressedChange={() => toggleSaved(id)}
        className="z-1 col-start-1 row-start-1 m-2.5 size-8! min-w-0! self-start justify-self-end rounded-full bg-background px-0! hover:bg-hover aria-pressed:bg-background aria-pressed:hover:bg-hover pointer-coarse:min-h-0! pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-touch-min pointer-coarse:after:-translate-x-1/2 pointer-coarse:after:-translate-y-1/2 pointer-coarse:after:content-['']"
      >
        <Icon name="heart" className="in-aria-pressed:fill-accent in-aria-pressed:text-accent" />
      </Toggle>
      <Button
        onClick={() => onAdd(product)}
        className="z-1 col-start-1 row-start-1 m-2.5 self-end opacity-0 focus-visible:opacity-100 group-focus-within:opacity-100 group-hover:opacity-100 motion-safe:transition-[opacity,background-color] motion-reduce:transition-none pointer-coarse:row-start-4 pointer-coarse:m-0 pointer-coarse:border pointer-coarse:border-input pointer-coarse:bg-surface pointer-coarse:text-foreground pointer-coarse:opacity-100 pointer-coarse:hover:bg-hover"
      >
        Add to cart<span className="sr-only">, {name}</span>
      </Button>
    </article>
  );
}

/** The card's shape while the products load. */
export function ProductSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      <AspectRatio ratio={4 / 3} className={photoShape}>
        <Skeleton shape="rect" className="size-full rounded-none" />
      </AspectRatio>
      <Skeleton width="70%" height={14} className="my-0.75" />
      <Skeleton width="35%" height={12} className="my-0.5" />
      <Skeleton shape="rect" className="mt-2 hidden h-touch-min pointer-coarse:block" />
    </div>
  );
}
