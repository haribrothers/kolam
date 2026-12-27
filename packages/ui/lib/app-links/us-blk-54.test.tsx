import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AppLinks } from "./app-links";

const show = (base?: string) => {
  const navigate = vi.fn();
  render(
    <AppLinks navigate={navigate} base={base}>
      <a href="/shop/checkout?step=2#pay">Checkout</a>
      <a href="/journal">Journal</a>
      <a href="https://example.com/">Elsewhere</a>
      <a href="/shop/receipt.pdf" download>
        Receipt
      </a>
      <a href="/shop/help" target="_blank" rel="noopener">
        Help
      </a>
      <a href="#photos">Photos</a>
      <a href="/shop/bag" onClick={(event) => event.preventDefault()}>
        Bag
      </a>
      <form action="/shop" aria-label="Find">
        <input name="q" aria-label="Search" defaultValue="blue mug" />
        <input name="sort" aria-label="Sort" defaultValue="" />
      </form>
      <form aria-label="Pay">
        <input name="card" aria-label="Card" />
      </form>
    </AppLinks>,
  );
  /** Clicks a link and says whether the browser was kept from following it. */
  const click = (name: string, keys = {}) => {
    const link = screen.getByRole("link", { name });
    const event = createEvent.click(link, keys);
    // jsdom can't load a page: stop the click once everything on the page has heard it.
    let kept = false;
    window.addEventListener(
      "click",
      (heard) => {
        kept = heard.defaultPrevented;
        heard.preventDefault();
      },
      { once: true },
    );
    fireEvent(link, event);
    return kept;
  };
  return { navigate, click };
};

describe("US-BLK-54 the links of a template's blocks", () => {
  it("hands a link of the app to the router, with its search and hash", () => {
    const { navigate, click } = show();
    expect(click("Checkout")).toBe(true);
    expect(navigate).toHaveBeenCalledExactlyOnceWith("/shop/checkout?step=2#pay");
  });

  it("gives the router the path without the folder the app is served from", () => {
    const { navigate, click } = show("/shop");
    click("Checkout");
    expect(navigate).toHaveBeenCalledExactlyOnceWith("/checkout?step=2#pay");
    expect(click("Journal")).toBe(false);
    expect(navigate).toHaveBeenCalledOnce();
  });

  it("leaves other sites, downloads, new tabs and places on the page to the browser", () => {
    const { navigate, click } = show();
    for (const name of ["Elsewhere", "Receipt", "Help", "Photos"]) expect(click(name)).toBe(false);
    expect(click("Checkout", { metaKey: true })).toBe(false);
    expect(click("Checkout", { button: 1 })).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });

  it("leaves a click that the block handled itself alone", () => {
    const { navigate, click } = show();
    click("Bag");
    expect(navigate).not.toHaveBeenCalled();
  });

  it("opens a search in the app, without its empty fields", () => {
    const { navigate } = show("/shop");
    fireEvent.submit(screen.getByRole("form", { name: "Find" }));
    expect(navigate).toHaveBeenCalledExactlyOnceWith("/?q=blue+mug");
  });

  it("leaves a form that goes nowhere to the block", () => {
    const { navigate } = show();
    window.addEventListener("submit", (event) => event.preventDefault(), { once: true });
    fireEvent.submit(screen.getByRole("form", { name: "Pay" }));
    expect(navigate).not.toHaveBeenCalled();
  });
});
