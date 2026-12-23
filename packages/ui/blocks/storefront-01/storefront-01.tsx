"use client";

import {
  type MouseEvent,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { type CartItem, MittiCartProvider, useMittiCart } from "../../lib/mitti-store/cart";
import { rupees } from "../../lib/mitti-store/format";
import { MittiHeader, type MittiLink, mittiLinks } from "../../lib/mitti-store/mitti-header";
import {
  type Product,
  productCategories,
  products as sampleProducts,
} from "../../lib/mitti-store/products";
import { totals } from "../../lib/mitti-store/store-config";
import { Button } from "../../src/button";
import { EmptyState } from "../../src/empty-state";
import { Icon, type IconName } from "../../src/icon";
import { ScrollArea } from "../../src/scroll-area";
import { Select, SelectItem } from "../../src/select";
import { SkeletonRegion } from "../../src/skeleton";
import { Toaster, toast } from "../../src/toast";
import { ToggleGroup, ToggleGroupItem } from "../../src/toggle-group";
import {
  type Browse,
  browseFromSearch,
  browseToUrl,
  type CategoryFilter,
  categoryLabel,
  everything,
  findProducts,
  type ShopView,
  type Sort,
  sorts,
} from "./browse";
import { ProductCard, ProductSkeleton } from "./product-card";
import { festiveEdit, type StorefrontBanner } from "./sample-data";

export interface Storefront01Props {
  /** The products, most popular first. Without them the shop shows its sample ones. */
  products?: Product[];
  /** The offer over the products, from 640 px up; null leaves it out. */
  banner?: StorefrontBanner | null;
  /** This page's own address, for the logo, the links and the search. */
  shopHref?: string;
  /** A product's page, with `{id}` where the product's id goes. */
  productHref?: string;
  cartHref?: string;
  accountHref?: string;
  journalHref?: string;
  /** The cart of a device that has none yet, such as a sample one. */
  initialItems?: CartItem[];
  /** The saved products of a device that has none yet. */
  initialSaved?: string[];
  /** Where the cart is kept in `localStorage`. Every page of a shop needs the same. */
  storageKey?: string;
  savedStorageKey?: string;
  /** Shows skeletons in the shape of the cards while the products load. */
  loading?: boolean;
  /** Says the products didn't load, in place of the grid. */
  error?: boolean;
  /** Gives the error a "Try again" button. */
  onRetry?: () => void;
  className?: string;
}

/**
 * A shop's front page: an offer, category chips, a search and sorting kept in the address, and a
 * grid of products to save and add to the cart. The cart stays on the device. Under 640 px a cart
 * bar and a tab bar sit at the bottom of the screen, above its home indicator when the page's
 * viewport has `viewport-fit=cover`. On its own it shows sample products; give it `products` and
 * it shows only yours.
 */
export function Storefront01({
  initialItems,
  initialSaved,
  storageKey,
  savedStorageKey,
  ...props
}: Storefront01Props) {
  return (
    <MittiCartProvider
      initialItems={initialItems}
      initialSaved={initialSaved}
      storageKey={storageKey}
      savedStorageKey={savedStorageKey}
    >
      <Shop {...props} />
    </MittiCartProvider>
  );
}

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** What is being looked at, kept in the address so a shared link shows the same products. */
function useBrowse() {
  const [browse, setBrowse] = useState(everything);
  // Read after the first render, so it matches the server's.
  useIsomorphicLayoutEffect(() => setBrowse(browseFromSearch(window.location.search)), []);
  const change = (part: Partial<Browse>) => {
    const next = { ...browse, ...part };
    setBrowse(next);
    try {
      window.history.replaceState(
        window.history.state,
        "",
        browseToUrl(window.location.href, next),
      );
    } catch {
      // A sandboxed frame can't change its address; the page still follows.
    }
  };
  return [browse, change] as const;
}

/** Whether a click should open the link itself, such as in a new tab. */
const opensElsewhere = (event: MouseEvent) =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;

const page = "mx-auto w-full max-w-360 px-4 sm:px-6 lg:px-10";

function Shop({
  products = sampleProducts,
  banner = festiveEdit,
  shopHref = "/",
  productHref = "/products/{id}",
  cartHref = "/checkout",
  accountHref = "/account",
  journalHref = "/journal",
  loading = false,
  error = false,
  onRetry,
  className,
}: Omit<Storefront01Props, "initialItems" | "initialSaved" | "storageKey" | "savedStorageKey">) {
  const root = useRef<HTMLDivElement>(null);
  const cart = useMittiCart();
  const [browse, change] = useBrowse();
  const found = findProducts(products, browse, cart.saved);
  const links = mittiLinks(shopHref, journalHref);
  const categoryHref = (category: CategoryFilter) =>
    category === "all"
      ? shopHref
      : links.find((link) => link.label === categoryLabel(category))?.href;

  /** Shows a category without loading the page again. */
  const showCategory = (category: CategoryFilter, event: MouseEvent) => {
    if (opensElsewhere(event)) return;
    event.preventDefault();
    change({ view: "shop", category, query: "" });
  };
  const onLinkClick = (link: MittiLink, event: MouseEvent) => {
    if (link.href === journalHref) return;
    const category =
      link.href === shopHref ? "all" : browseFromSearch(link.href.split("?")[1] ?? "").category;
    showCategory(category, event);
  };

  const add = (product: Product) => {
    cart.add(product.id);
    toast.success({
      // One toast that keeps up, rather than a pile of them.
      id: "mitti-cart",
      title: `Added ${product.name} to cart`,
      duration: 5000,
      action: {
        label: "View cart",
        // The cart's own link, so a router that follows links gets this one too.
        onClick: () => root.current?.querySelector<HTMLElement>("[data-mitti-cart]")?.click(),
      },
    });
  };

  const openTab = (view: ShopView, event: MouseEvent) => {
    if (opensElsewhere(event)) return;
    event.preventDefault();
    change({ ...everything, sort: browse.sort, view });
    window.scrollTo({ top: 0 });
    if (view !== "search") return;
    // The header has a search for each width; the one on show takes focus.
    const fields = root.current?.querySelectorAll<HTMLInputElement>("header input[type=search]");
    for (const field of fields ?? []) if (field.offsetParent) field.focus();
  };

  return (
    <div
      ref={root}
      data-slot="storefront-01"
      className={`bg-background text-foreground ${cart.count > 0 ? "max-sm:pb-40" : "max-sm:pb-24"} ${className ?? ""}`}
    >
      <MittiHeader
        homeHref={shopHref}
        links={links}
        searchHref={shopHref}
        accountHref={accountHref}
        cartHref={cartHref}
        currentHref={browse.view === "shop" ? categoryHref(browse.category) : undefined}
        query={browse.query}
        onQueryChange={(query) => change({ query })}
        onLinkClick={onLinkClick}
        className="max-sm:border-b-0"
      />
      <h1 className={browse.view === "saved" ? `${page} h3 pt-1 pb-3 sm:pt-6 sm:pb-0` : "sr-only"}>
        {browse.view === "saved"
          ? "Saved"
          : browse.category === "all"
            ? "Shop all"
            : categoryLabel(browse.category)}
      </h1>
      {banner && browse.view !== "saved" ? (
        <Banner
          banner={banner}
          href={categoryHref(banner.action.category) ?? shopHref}
          onClick={(event) => showCategory(banner.action.category, event)}
        />
      ) : null}
      <Toolbar
        browse={browse}
        count={loading || error ? undefined : found.length}
        onChange={change}
      />
      <div className={`${page} pt-4 pb-10 sm:pt-5`}>
        {error ? (
          <EmptyState
            variant="error"
            headingLevel={2}
            title="The products didn’t load."
            description="Check your connection and try again."
            action={onRetry ? <Button onClick={onRetry}>Try again</Button> : undefined}
          />
        ) : loading ? (
          <SkeletonRegion label="Loading the products" className={grid}>
            {["a", "b", "c", "d", "e", "f", "g", "h"].map((key) => (
              <ProductSkeleton key={key} />
            ))}
          </SkeletonRegion>
        ) : found.length > 0 ? (
          <ul className={grid}>
            {found.map((product, index) => (
              <li key={product.id}>
                <ProductCard
                  product={product}
                  href={productHref.replace("{id}", encodeURIComponent(product.id))}
                  eager={index < 4}
                  onAdd={add}
                />
              </li>
            ))}
          </ul>
        ) : (
          <Nothing browse={browse} onShowAll={() => change(everything)} />
        )}
      </div>
      <PhoneBars
        view={browse.query && browse.view === "shop" ? "search" : browse.view}
        shopHref={shopHref}
        accountHref={accountHref}
        cartHref={cartHref}
        products={products}
        onTab={openTab}
      />
      <Toaster
        className={
          cart.count > 0
            ? "max-sm:bottom-[calc(--spacing(36)+env(safe-area-inset-bottom))]"
            : "max-sm:bottom-[calc(--spacing(20)+env(safe-area-inset-bottom))]"
        }
      />
    </div>
  );
}

/** Two columns, three from 1024 px and four from 1280 px. */
const grid = "grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-4 lg:grid-cols-3 xl:grid-cols-4";

function Banner({
  banner,
  href,
  onClick,
}: {
  banner: StorefrontBanner;
  href: string;
  onClick: (event: MouseEvent) => void;
}) {
  const { eyebrow, title, text, action } = banner;
  return (
    <div className={`${page} pt-5 max-sm:hidden`}>
      <section
        data-slot="storefront-banner"
        aria-label={eyebrow ?? title}
        className="relative isolate flex min-h-37.5 items-center gap-6 overflow-hidden rounded-card bg-warning-subtle px-6 py-6 lg:px-9"
      >
        <Kolam />
        <div className="min-w-0 flex-1">
          {eyebrow ? (
            <p className="font-semibold text-accent-text text-xs uppercase tracking-wider">
              {eyebrow}
            </p>
          ) : null}
          <h2 className="h2 mt-1 text-balance">{title}</h2>
          {text ? <p className="mt-1.5 text-muted-foreground text-sm">{text}</p> : null}
        </div>
        <Button size="lg" render={<a href={href} onClick={onClick} />} className="md:me-44">
          {action.label}
        </Button>
      </section>
    </div>
  );
}

/** Rows of dots with one kolam drawn round thirteen of them. */
function Kolam() {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      viewBox="-820 -70 900 140"
      preserveAspectRatio="xMaxYMid slice"
      className="absolute inset-y-0 end-0 -z-1 h-full w-3/5 mask-l-from-60% max-md:hidden rtl:-scale-x-100"
    >
      <pattern id={`${id}-dots`} width="40" height="40" patternUnits="userSpaceOnUse">
        <g className="fill-chart-4">
          <circle cx="20" cy="20" r="1.6" />
          <circle cx="0" cy="0" r="1.6" />
          <circle cx="40" cy="0" r="1.6" />
          <circle cx="0" cy="40" r="1.6" />
          <circle cx="40" cy="40" r="1.6" />
        </g>
      </pattern>
      <rect x="-820" y="-70" width="900" height="140" fill={`url(#${id}-dots)`} />
      <g fill="none" strokeWidth="1.8" className="stroke-accent-text">
        <circle r="10.2" />
        {/* A quarter of the drawing, turned four times. */}
        {[0, 90, 180, 270].map((turn) => (
          <path
            key={turn}
            transform={`rotate(${turn})`}
            d="M0-30H30C36.8-30 42.4-28 47.2-32.8A10.2 10.2 0 0 0 32.8-47.2C28-42.4 30-36.8 30-30V0M-12.8-12.8C-8-17.6-10-23.2-10-30C-10-36.8-12-42.4-7.2-47.2A10.2 10.2 0 0 1 7.2-47.2C12-42.4 10-36.8 10-30C10-23.2 8-17.6 12.8-12.8"
          />
        ))}
      </g>
    </svg>
  );
}

const chip =
  "h-8 rounded-full! border border-input bg-surface px-3.5 font-medium aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary-hover";

function Toolbar({
  browse: { category, sort },
  count,
  onChange,
}: {
  browse: Browse;
  /** How many products are on show; undefined while there are none to count. */
  count: number | undefined;
  onChange: (part: Partial<Browse>) => void;
}) {
  const chips = useRef<HTMLDivElement>(null);
  // A category picked elsewhere, such as in the menu, brings its chip into the row's view.
  useEffect(() => {
    const picked = chips.current?.querySelector(`[data-category="${category}"]`);
    const row = picked?.closest("[data-slot=scroll-area-viewport]");
    if (!picked || !row) return;
    const [at, view] = [picked.getBoundingClientRect(), row.getBoundingClientRect()];
    if (at.left < view.left) row.scrollLeft += at.left - view.left - 24;
    else if (at.right > view.right) row.scrollLeft += at.right - view.right + 24;
  }, [category]);
  return (
    <div
      ref={chips}
      className="mx-auto flex w-full max-w-360 flex-wrap items-center gap-x-4 gap-y-2 sm:px-6 sm:pt-4 lg:px-10"
    >
      <ScrollArea
        orientation="horizontal"
        aria-label="Categories"
        className="-m-1 max-sm:w-[calc(100%+(--spacing(2)))] max-sm:border-border max-sm:border-b sm:flex-1 [&_[data-slot=scroll-area-scrollbar]]:hidden"
      >
        <ToggleGroup
          type="single"
          required
          size="sm"
          aria-label="Category"
          value={category}
          onValueChange={(value) => onChange({ category: value as CategoryFilter })}
          className="gap-2 rounded-none border-0 bg-transparent p-1 max-sm:px-5 max-sm:pb-3"
        >
          {[{ id: "all" as const, label: "All" }, ...productCategories].map(({ id, label }) => (
            <ToggleGroupItem key={id} value={id} data-category={id} className={chip}>
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </ScrollArea>
      <div className="flex items-center gap-3 max-sm:w-full max-sm:justify-between max-sm:px-4 max-sm:pt-1">
        <p role="status" className="text-muted-foreground text-sm tabular-nums">
          {count === undefined ? null : (
            <bdi>
              {count} {count === 1 ? "product" : "products"}
            </bdi>
          )}
        </p>
        <Select
          aria-label="Sort"
          value={sort}
          onValueChange={(value) => onChange({ sort: value as Sort })}
          className="[&_[data-slot=select-trigger]]:gap-1 [&_[data-slot=select-trigger]]:before:content-['Sort:']"
        >
          {sorts.map(({ id, label }) => (
            <SelectItem key={id} value={id}>
              {label}
            </SelectItem>
          ))}
        </Select>
      </div>
    </div>
  );
}

/** Why there is nothing to show, and the way back to everything. */
function Nothing({ browse, onShowAll }: { browse: Browse; onShowAll: () => void }) {
  const query = browse.query.trim();
  const [title, description, icon]: [string, string, IconName] = query
    ? [`No results for “${query}”.`, "Check the spelling or browse all products.", "search"]
    : browse.view === "saved" && browse.category === "all"
      ? ["Nothing saved yet.", "Tap the heart on a product to keep it here.", "heart"]
      : [`Nothing in ${categoryLabel(browse.category)} yet.`, "Browse all products.", "search"];
  return (
    <EmptyState
      variant="no-results"
      headingLevel={2}
      icon={<Icon name={icon} />}
      title={title}
      description={description}
      action={
        <Button variant="outline" onClick={onShowAll}>
          Show all
        </Button>
      }
    />
  );
}

/** At the bottom of a phone's screen: what is in the cart, over the tabs. */
function PhoneBars({
  view,
  shopHref,
  accountHref,
  cartHref,
  products,
  onTab,
}: {
  view: ShopView;
  shopHref: string;
  accountHref: string;
  cartHref: string;
  products: readonly Product[];
  onTab: (view: ShopView, event: MouseEvent) => void;
}) {
  const { items, count } = useMittiCart();
  const { subtotal } = totals(
    items.map((item) => ({ ...item, price: products.find(({ id }) => id === item.id)?.price })),
  );
  const join = shopHref.includes("?") ? "&" : "?";
  return (
    <div
      data-slot="storefront-bars"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-(--z-sticky) sm:hidden"
    >
      {count > 0 ? (
        <a
          href={cartHref}
          data-slot="storefront-cart-bar"
          className="pointer-events-auto mx-3 mb-3 flex min-h-13 items-center justify-between gap-4 rounded-card bg-primary px-4 text-primary-foreground text-sm shadow-overlay outline-none focus-visible:shadow-focus-ring motion-safe:starting:translate-y-2 motion-safe:starting:opacity-0 motion-safe:transition-[translate,opacity] motion-safe:duration-(--duration-base) motion-safe:ease-enter"
        >
          <bdi className="tabular-nums">
            {count} {count === 1 ? "item" : "items"} · {rupees(subtotal)}
          </bdi>
          <span className="font-semibold">View cart</span>
        </a>
      ) : null}
      <nav
        aria-label="Shop tabs"
        className="pointer-events-auto border-border border-t bg-background pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="grid grid-cols-4">
          <Tab
            icon="home"
            href={shopHref}
            current={view === "shop"}
            onClick={(e) => onTab("shop", e)}
          >
            Shop
          </Tab>
          <Tab
            icon="search"
            href={`${shopHref}${join}view=search`}
            current={view === "search"}
            onClick={(e) => onTab("search", e)}
          >
            Search
          </Tab>
          <Tab
            icon="heart"
            href={`${shopHref}${join}view=saved`}
            current={view === "saved"}
            onClick={(e) => onTab("saved", e)}
          >
            Saved
          </Tab>
          <Tab icon="user" href={accountHref}>
            Account
          </Tab>
        </ul>
      </nav>
    </div>
  );
}

function Tab({
  icon,
  href,
  current = false,
  onClick,
  children,
}: {
  icon: IconName;
  href: string;
  current?: boolean;
  onClick?: (event: MouseEvent) => void;
  children: ReactNode;
}) {
  return (
    <li>
      <a
        href={href}
        onClick={onClick}
        aria-current={current ? "page" : undefined}
        className="flex min-h-16 flex-col items-center justify-center gap-1 text-muted-foreground text-xs outline-none focus-visible:shadow-focus-ring focus-visible:rounded-control aria-[current=page]:font-semibold aria-[current=page]:text-foreground"
      >
        <Icon name={icon} size="lg" strokeWidth={current ? 2.25 : 1.75} />
        {children}
      </a>
    </li>
  );
}
