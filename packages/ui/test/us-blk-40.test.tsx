import { primitiveNames } from "@internal/testing";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { browseFromSearch, browseToUrl, findProducts } from "../blocks/storefront-01/browse";
import { sampleCart, sampleSaved } from "../blocks/storefront-01/sample-data";
import { Storefront01, type Storefront01Props } from "../blocks/storefront-01/storefront-01";
import { products } from "../lib/mitti-store/products";
import { PrimitivesProvider } from "../src/primitives";
import { expectUsesMatchImports } from "./blocks";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
  Element.prototype.getAnimations ??= () => [];
  window.scrollTo = () => {};
});
beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/shop");
});

const cards = () =>
  screen
    .queryAllByRole("article")
    .map((card) => within(card).getByRole("heading").textContent as string);

describe.each(primitiveNames)("US-BLK-40 Storefront with a banner and a grid (%s)", (name) => {
  const show = (props: Storefront01Props = {}) =>
    render(
      <PrimitivesProvider value={name}>
        <Storefront01
          initialItems={sampleCart}
          initialSaved={sampleSaved}
          shopHref="/shop"
          {...props}
        />
      </PrimitivesProvider>,
    );

  it("shows the offer line, the header and one title for the page", () => {
    show();
    const header = within(screen.getByRole("banner"));
    expect(
      header.getByText("Free shipping on orders over ₹2,000 · Easy 7-day returns"),
    ).toBeVisible();
    const nav = within(header.getByRole("navigation", { name: "Shop" }));
    expect(nav.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Shop all",
      "Kitchen",
      "Textiles",
      "Decor",
      "Festive",
      "Journal",
    ]);
    expect(header.getByPlaceholderText("Search mugs, planters…")).toBeInTheDocument();
    expect(header.getByRole("link", { name: "Account" })).toBeInTheDocument();
    expect(header.getByRole("link", { name: "Cart, 4 items" })).toHaveTextContent("4");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("applies the Festive filter from the banner's button", async () => {
    show();
    const banner = within(screen.getByRole("region", { name: "Festive edit" }));
    expect(banner.getByText("Festive edit")).toHaveClass("uppercase");
    expect(banner.getByRole("heading", { name: "Light up the season, by hand" })).toBeVisible();
    expect(
      banner.getByText("Brass, clay and block print from 40 makers across India."),
    ).toBeVisible();
    await userEvent.click(banner.getByRole("link", { name: "Shop the edit" }));
    expect(screen.getByRole("button", { name: "Festive" })).toHaveAttribute("aria-pressed", "true");
    expect(cards()).toEqual(["Clay Diya Pair", "Brass Lota Vase"]);
    expect(window.location.search).toBe("?category=festive");
  });

  it("filters with the chips and keeps the count up", async () => {
    show();
    const chips = within(screen.getByRole("group", { name: "Category" }));
    expect(chips.getAllByRole("button").map((chip) => chip.textContent)).toEqual([
      "All",
      "Kitchen",
      "Textiles",
      "Decor",
      "Garden",
      "Festive",
    ]);
    expect(screen.getByText("8 products")).toBeVisible();
    await userEvent.click(chips.getByRole("button", { name: "Kitchen" }));
    expect(screen.getByText("3 products")).toBeVisible();
    await userEvent.click(chips.getByRole("button", { name: "Decor" }));
    expect(screen.getByText("1 product")).toBeVisible();
    expect(cards()).toEqual(["Terracotta Planter, Medium"]);
    // One chip is always on.
    await userEvent.click(chips.getByRole("button", { name: "Decor" }));
    expect(chips.getByRole("button", { name: "Decor" })).toHaveAttribute("aria-pressed", "true");
  });

  it("filters from the header's links, and marks the one on show", async () => {
    show();
    const nav = within(screen.getByRole("navigation", { name: "Shop" }));
    expect(nav.getByRole("link", { name: "Shop all" })).toHaveAttribute("aria-current", "page");
    await userEvent.click(nav.getByRole("link", { name: "Textiles" }));
    expect(nav.getByRole("link", { name: "Textiles" })).toHaveAttribute("aria-current", "page");
    expect(cards()).toEqual(["Block-print Table Runner", "Handwoven Throw, Teal"]);
  });

  it("sorts by Popular, Newest and both ways by price", async () => {
    show();
    const sort = screen.getByRole("combobox", { name: "Sort" });
    expect(sort).toHaveTextContent("Popular");
    await userEvent.click(sort);
    expect((await screen.findAllByRole("option")).map((option) => option.textContent)).toEqual([
      "Popular",
      "Newest",
      "Price: low to high",
      "Price: high to low",
    ]);
    await userEvent.click(screen.getByRole("option", { name: "Price: low to high" }));
    expect(cards()[0]).toBe("Handwoven Throw, Teal");
    expect(cards()[7]).toBe("Stoneware Bowl Set of 4");
    expect(window.location.search).toBe("?sort=price-asc");
  });

  it("gives each card its photo, name, price, rating and New badge", () => {
    show();
    const [mug, , runner] = screen.getAllByRole("article");
    if (!mug || !runner) throw new Error("There are no cards.");
    const photo = mug.querySelector("img");
    expect(photo).toHaveAttribute("width", "800");
    expect(photo).toHaveAttribute("height", "597");
    expect(within(mug).getByRole("link", { name: "Kolam Mug, Indigo" })).toHaveAttribute(
      "href",
      "/products/kolam-mug-indigo",
    );
    expect(within(mug).getByText("₹1,200")).toHaveClass("tabular-nums");
    expect(within(mug).getByText("4.8 (214)")).toBeInTheDocument();
    expect(within(mug).queryByText("New")).toBeNull();
    expect(within(runner).getByText("New")).toBeInTheDocument();
    // Photos below the first row wait until they are near the screen.
    const loading = [...document.querySelectorAll("article img")].map((img) =>
      img.getAttribute("loading"),
    );
    expect(loading).toEqual([...Array(4).fill("eager"), ...Array(4).fill("lazy")]);
  });

  it("says a category is empty and leads back to everything", async () => {
    show();
    await userEvent.click(screen.getByRole("button", { name: "Garden" }));
    expect(screen.getByText("Nothing in Garden yet.")).toBeVisible();
    expect(screen.getByText("Browse all products.")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Show all" }));
    expect(cards()).toHaveLength(8);
  });

  it("searches names and categories as someone types", async () => {
    show();
    await userEvent.type(screen.getByPlaceholderText("Search mugs, planters…"), "teal");
    expect(cards()).toEqual(["Handwoven Throw, Teal"]);
    await userEvent.type(screen.getByPlaceholderText("Search mugs, planters…"), "x");
    expect(screen.getByText("No results for “tealx”.")).toBeVisible();
  });

  it("shows skeletons while loading, and an error with a way to try again", async () => {
    const onRetry = vi.fn();
    const { unmount } = show({ loading: true });
    expect(screen.getByText("Loading the products")).toBeInTheDocument();
    expect(screen.queryByRole("article")).toBeNull();
    unmount();
    show({ error: true, onRetry });
    expect(screen.getByText("The products didn’t load.")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("shows someone's own products and no banner when told so", () => {
    const [mug] = products;
    if (!mug) throw new Error("There are no sample products.");
    show({
      products: [{ ...mug, id: "tea cup", name: "Tea cup" }],
      banner: null,
      productHref: "/p/{id}/",
    });
    expect(cards()).toEqual(["Tea cup"]);
    expect(screen.getByRole("link", { name: "Tea cup" })).toHaveAttribute("href", "/p/tea%20cup/");
    expect(screen.queryByRole("region", { name: "Festive edit" })).toBeNull();
  });

  it("has no axe violations, full and empty", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: "Garden" }));
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-BLK-40 What the address holds", () => {
  it("reads the view, category, order and search, and ignores what it doesn't know", () => {
    expect(browseFromSearch("?category=decor&sort=newest&q=pot&view=saved")).toEqual({
      view: "saved",
      category: "decor",
      sort: "newest",
      query: "pot",
    });
    expect(browseFromSearch("?category=cars&sort=up&view=x")).toEqual({
      view: "shop",
      category: "all",
      sort: "popular",
      query: "",
    });
  });

  it("writes only what isn't the default, beside what was there", () => {
    const shown = { view: "shop", category: "festive", sort: "popular", query: " diya " } as const;
    expect(browseToUrl("https://shop.example/?ref=mail&sort=newest", shown)).toBe(
      "https://shop.example/?ref=mail&category=festive&q=diya",
    );
  });

  it("puts the latest products first under Newest", () => {
    const found = findProducts(products, { ...browseFromSearch(""), sort: "newest" }, []);
    expect(found.slice(0, 2).map(({ name }) => name)).toEqual([
      "Block-print Table Runner",
      "Brass Lota Vase",
    ]);
  });

  it("lists every component it uses, and no packages", () =>
    expectUsesMatchImports(
      "storefront-01",
      ["storefront-01.tsx", "product-card.tsx", "browse.ts", "sample-data.ts"],
      [],
    ));
});
