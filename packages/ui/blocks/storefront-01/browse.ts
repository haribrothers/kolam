import {
  type Product,
  type ProductCategory,
  productCategories,
} from "../../lib/mitti-store/products";

export type CategoryFilter = ProductCategory | "all";

export const sorts = [
  { id: "popular", label: "Popular" },
  { id: "newest", label: "Newest" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
] as const;

export type Sort = (typeof sorts)[number]["id"];

/** What someone is looking at: the whole shop, the search a phone's tab opens, or saved products. */
export type ShopView = "shop" | "search" | "saved";

export interface Browse {
  view: ShopView;
  category: CategoryFilter;
  sort: Sort;
  query: string;
}

export const everything: Browse = { view: "shop", category: "all", sort: "popular", query: "" };

/** Reads `?category=`, `?sort=`, `?q=` and `?view=`; anything unknown is the default. */
export function browseFromSearch(search: string): Browse {
  const params = new URLSearchParams(search);
  const view = params.get("view");
  return {
    view: view === "saved" || view === "search" ? view : "shop",
    category: productCategories.find(({ id }) => id === params.get("category"))?.id ?? "all",
    sort: sorts.find(({ id }) => id === params.get("sort"))?.id ?? "popular",
    query: params.get("q") ?? "",
  };
}

/** Writes them into an address, leaving out what is at its default and keeping everything else. */
export function browseToUrl(address: string, { view, category, sort, query }: Browse): string {
  const url = new URL(address);
  const set = (name: string, value: string, fallback: string) =>
    value === fallback ? url.searchParams.delete(name) : url.searchParams.set(name, value);
  set("view", view, everything.view);
  set("category", category, everything.category);
  set("sort", sort, everything.sort);
  set("q", query.trim(), everything.query);
  return url.toString();
}

export const categoryLabel = (category: CategoryFilter) =>
  productCategories.find(({ id }) => id === category)?.label ?? "All";

const order: Record<Sort, (a: Product, b: Product) => number> = {
  // The shop lists its products by popularity already.
  popular: () => 0,
  newest: (a, b) => b.addedAt.localeCompare(a.addedAt),
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
};

/** The products to show, in order. A search matches when every word is in the name or category. */
export function findProducts(
  products: readonly Product[],
  { view, category, sort, query }: Browse,
  saved: readonly string[],
): Product[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return products
    .filter((product) => {
      if (view === "saved" && !saved.includes(product.id)) return false;
      if (category !== "all" && product.category !== category) return false;
      const text = `${product.name} ${categoryLabel(product.category)}`.toLowerCase();
      return words.every((word) => text.includes(word));
    })
    .sort(order[sort]);
}
