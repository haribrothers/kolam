import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { primitiveNames } from "@internal/testing";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { products } from "../lib/mitti-store/products";
import { PrimitivesProvider } from "../src/primitives";
import { productDetails, productIds } from "../templates/store/shared/catalog";
import { routes } from "../templates/store/vite/routes";

beforeAll(() => {
  Element.prototype.getAnimations ??= () => [];
});
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});

describe.each(primitiveNames)("US-BLK-54 The shop template (%s)", (name) => {
  const open = (address: string) => {
    const router = createMemoryRouter(routes, { initialEntries: [address] });
    const view = render(
      <PrimitivesProvider value={name}>
        <RouterProvider router={router} />
      </PrimitivesProvider>,
    );
    return { ...view, at: () => router.state.location.pathname };
  };
  const title = (text: string | RegExp) => screen.findByRole("heading", { level: 1, name: text });

  it("goes from the shop to a product to the checkout inside the app", async () => {
    const user = userEvent.setup();
    const { at } = open("/");
    await user.click(await screen.findByRole("link", { name: /Brass Lota Vase/ }));
    expect(await title("Brass Lota Vase")).toBeVisible();
    expect(at()).toBe("/products/brass-lota-vase");
    await user.click(screen.getByRole("button", { name: "Add to cart" }));
    await user.click(screen.getByRole("link", { name: /^Cart/ }));
    expect(await title("Checkout")).toBeVisible();
    expect(at()).toBe("/checkout");
    expect(screen.getAllByText("Brass Lota Vase").length).toBeGreaterThan(0);
  });

  it("shows the sample order at its own address", async () => {
    open("/orders/MTI-20481");
    expect(await title("Thank you, Meera. Your order is confirmed.")).toBeVisible();
  });

  it.each([
    ["/products/nothing", "We don’t have that product"],
    ["/orders/MTI-1", "We can’t find that order"],
  ])("says so at an address with nothing behind it: %s", async (address, text) => {
    const { at } = open(address);
    expect(await title(text)).toBeVisible();
    await userEvent.click(screen.getByRole("link", { name: "Browse the shop" }));
    await screen.findByRole("link", { name: /Clay Diya Pair/ });
    expect(at()).toBe("/");
  });

  it("leaves out the link to a journal that the shop doesn't have", async () => {
    open("/checkout");
    expect(await title("Your cart is empty")).toBeVisible();
    expect(screen.queryByRole("link", { name: "Journal" })).toBeNull();
  });

  it.each(["/", "/products/clay-diya-pair", "/checkout", "/orders/MTI-20481", "/orders/MTI-1"])(
    "has one main landmark, one main heading and no accessibility problems at %s",
    async (address) => {
      const { container } = open(address);
      await screen.findByRole("main");
      expect(screen.getAllByRole("main")).toHaveLength(1);
      expect(within(container).getAllByRole("heading", { level: 1 })).toHaveLength(1);
      expect((await axe(container)).violations).toEqual([]);
    },
  );
});

describe("US-BLK-54 The shop template's data", () => {
  it("has a full page for every product of the shop", () => {
    for (const id of productIds) {
      const details = productDetails(id);
      expect(details?.description, id).toBeTruthy();
      expect(details?.photos.length, id).toBeGreaterThan(0);
    }
    expect(productIds).toHaveLength(products.length);
  });

  it("lists every item its files import, and nothing else", async () => {
    const root = path.join("templates", "store");
    const found = await readdir(root, { recursive: true });
    const imported = new Set<string>();
    for (const file of found.filter((one) => /\.tsx?$/.test(one))) {
      const code = await readFile(path.join(root, file), "utf8");
      for (const [, item] of code.matchAll(/from "(?:\.\.\/)+(?:src|lib|blocks)\/([a-z0-9-]+)/g)) {
        if (item) imported.add(item);
      }
    }
    const { uses } = JSON.parse(await readFile(path.join(root, "item.json"), "utf8"));
    expect([...imported].sort()).toEqual([...uses].sort());
  });
});
