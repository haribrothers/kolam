import { act, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type MittiCart,
  MittiCartProvider,
  type MittiCartProviderProps,
  useMittiCart,
} from "./cart";

const cartKey = "kolam-storefront-01-cart";
const savedKey = "kolam-storefront-01-saved";

let cart: MittiCart;
function Shop() {
  cart = useMittiCart();
  return (
    <p>
      {cart.ready ? "ready" : "waiting"}:{" "}
      {cart.items.map((i) => `${i.quantity}×${i.id}`).join(", ")}
    </p>
  );
}
const open = (props: MittiCartProviderProps = {}) =>
  render(
    <StrictMode>
      <MittiCartProvider {...props}>
        <Shop />
      </MittiCartProvider>
    </StrictMode>,
  );
const stored = (key: string) => JSON.parse(localStorage.getItem(key) ?? "null") as unknown;

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("US-BLK-41 one cart for every page of the shop", () => {
  it("adds products, sets how many there are, and takes them out", () => {
    open();
    act(() => cart.add("mug"));
    act(() => cart.add("bowl", 2));
    act(() => cart.add("mug"));
    expect(cart.items).toEqual([
      { id: "mug", quantity: 2 },
      { id: "bowl", quantity: 2 },
    ]);
    expect(cart.count).toBe(4);
    act(() => cart.setQuantity("mug", 5));
    act(() => cart.setQuantity("bowl", 0));
    expect(cart.items).toEqual([{ id: "mug", quantity: 5 }]);
    act(() => cart.remove("mug"));
    expect(cart.count).toBe(0);
  });

  it("counts two adds made before the page has drawn again", () => {
    open();
    act(() => {
      cart.add("mug");
      cart.add("mug");
    });
    expect(cart.count).toBe(2);
  });

  it("keeps product ids and quantities only, and shows the same cart on the next page", () => {
    const first = open();
    act(() => cart.add("mug", 3));
    act(() => cart.toggleSaved("bowl"));
    expect(stored(cartKey)).toEqual([{ id: "mug", quantity: 3 }]);
    expect(stored(savedKey)).toEqual(["bowl"]);
    first.unmount();
    open({ initialItems: [{ id: "vase", quantity: 1 }] });
    expect(screen.getByText("ready: 3×mug")).toBeInTheDocument();
    expect(cart.saved).toEqual(["bowl"]);
  });

  it("starts a new device with the sample cart, and an emptied one stays empty", () => {
    const sample = { initialItems: [{ id: "vase", quantity: 1 }] };
    const first = open(sample);
    expect(cart.count).toBe(1);
    act(() => cart.clear());
    first.unmount();
    open(sample);
    expect(cart.ready).toBe(true);
    expect(cart.count).toBe(0);
  });

  it("draws an empty cart on the server, so the first render in the browser matches", () => {
    localStorage.setItem(cartKey, JSON.stringify([{ id: "mug", quantity: 3 }]));
    expect(
      renderToString(
        <MittiCartProvider initialItems={[{ id: "vase", quantity: 1 }]}>
          <Shop />
        </MittiCartProvider>,
      ).replaceAll("<!-- -->", ""),
    ).toBe("<p>waiting: </p>");
  });

  it("saves a product and takes it off again", () => {
    open();
    act(() => cart.toggleSaved("mug"));
    act(() => cart.toggleSaved("bowl"));
    expect(cart.saved).toEqual(["mug", "bowl"]);
    act(() => cart.toggleSaved("mug"));
    expect(cart.saved).toEqual(["bowl"]);
  });

  it.each([
    ["text that isn't JSON", "{oops"],
    ["something else", '{"mug":2}'],
    [
      "entries that aren't items",
      '[null,7,{"id":3,"quantity":1},{"id":"mug"},{"id":"a","quantity":-2}]',
    ],
  ])("reads %s as an empty cart", (_name, text) => {
    localStorage.setItem(cartKey, text);
    open({ initialItems: [{ id: "vase", quantity: 1 }] });
    expect(cart.items).toEqual([]);
    act(() => cart.add("mug"));
    expect(stored(cartKey)).toEqual([{ id: "mug", quantity: 1 }]);
  });

  it("works until the page is closed when storage is blocked", () => {
    const blocked = () => {
      throw new DOMException("Blocked", "SecurityError");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);
    open({ initialItems: [{ id: "vase", quantity: 1 }] });
    act(() => cart.add("vase"));
    expect(cart.count).toBe(2);
  });

  it("follows what another tab changes", () => {
    open();
    act(() => cart.add("mug"));
    const change = (value: string | null) =>
      act(() => {
        if (value === null) localStorage.removeItem(cartKey);
        else localStorage.setItem(cartKey, value);
        window.dispatchEvent(new StorageEvent("storage", { key: cartKey, newValue: value }));
      });
    change(JSON.stringify([{ id: "bowl", quantity: 4 }]));
    expect(cart.items).toEqual([{ id: "bowl", quantity: 4 }]);
    change(null);
    expect(cart.items).toEqual([]);
  });

  it("reads the cart again when the browser goes back to a page it kept", () => {
    open();
    localStorage.setItem(cartKey, JSON.stringify([{ id: "bowl", quantity: 4 }]));
    act(() => {
      window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    });
    expect(cart.count).toBe(4);
  });

  it("says what is missing when it is used without its provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Shop />)).toThrow("useMittiCart must be used inside a MittiCartProvider.");
  });
});
