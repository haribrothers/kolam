import { primitiveNames } from "@internal/testing";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ProductDetail01 } from "../blocks/product-detail-01/product-detail-01";
import { sampleProduct } from "../blocks/product-detail-01/sample-data";
import { PrimitivesProvider } from "../src/primitives";
import { expectUsesMatchImports } from "./blocks";

const front = "/images/mitti/mug/01_kolam_mug_indigo_front.jpg";
beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe.each(primitiveNames)("US-BLK-42 Photos of the product (%s)", (name) => {
  const show = () =>
    render(
      <PrimitivesProvider value={name}>
        <ProductDetail01 />
      </PrimitivesProvider>,
    );
  // The rail with its photo is the wide layout, the carousel the narrow one: CSS shows one.
  const wide = () => {
    const found = document.querySelector<HTMLElement>("[data-slot=product-photos]");
    if (!found) throw new Error("There is no rail.");
    return within(found);
  };
  const rail = () => wide().getByRole("group", { name: "Photos of Kolam Mug, Indigo" });
  const thumb = (label: string) => wide().getByRole("button", { name: label });
  const main = () => wide().getByRole("img");
  const badge = () => wide().getByRole("status");
  const slides = () => screen.getByRole("region", { name: "Photos of Kolam Mug, Indigo" });

  it("shows four thumbnails, with the front photo big and labelled", () => {
    show();
    const thumbs = within(rail()).getAllByRole("button");
    expect(thumbs.map((one) => one.getAttribute("aria-label"))).toEqual([
      "Front",
      "Three-quarter",
      "Overhead",
      "Detail",
    ]);
    expect(main()).toHaveAttribute("src", front);
    expect(main()).toHaveAccessibleName("Kolam Mug, Indigo, front");
    expect(badge()).toHaveTextContent("Front");
    expect(thumb("Front")).toHaveAttribute("aria-pressed", "true");
  });

  it("changes the photo and its label with a click, and rings that thumbnail alone", async () => {
    show();
    for (const label of ["Three-quarter", "Overhead", "Detail"]) {
      await userEvent.click(thumb(label));
      expect(badge()).toHaveTextContent(label);
      expect(main()).toHaveAccessibleName(`Kolam Mug, Indigo, ${label.toLowerCase()}`);
      const pressed = within(rail()).getAllByRole("button", { pressed: true });
      expect(pressed).toEqual([thumb(label)]);
    }
    expect(thumb("Detail")).toHaveClass("aria-pressed:ring-[1.5px]", "ring-primary");
  });

  it("keeps the photo when its own thumbnail is clicked again", async () => {
    show();
    await userEvent.click(thumb("Overhead"));
    await userEvent.click(thumb("Overhead"));
    expect(thumb("Overhead")).toHaveAttribute("aria-pressed", "true");
    expect(badge()).toHaveTextContent("Overhead");
  });

  it("moves through the photos with Arrow Up and Down", async () => {
    show();
    act(() => thumb("Front").focus());
    await userEvent.keyboard("{ArrowDown}");
    expect(thumb("Three-quarter")).toHaveFocus();
    expect(badge()).toHaveTextContent("Three-quarter");
    await userEvent.keyboard("{ArrowDown}");
    expect(badge()).toHaveTextContent("Overhead");
    await userEvent.keyboard("{ArrowUp}");
    expect(thumb("Three-quarter")).toHaveFocus();
    expect(badge()).toHaveTextContent("Three-quarter");
  });

  it("has the same photos as slides with dots for a small screen", async () => {
    show();
    const photos = [...slides().querySelectorAll("img")];
    expect(photos.map((one) => one.alt)).toEqual([
      "Kolam Mug, Indigo, front",
      "Kolam Mug, Indigo, three-quarter",
      "Kolam Mug, Indigo, overhead",
      "Kolam Mug, Indigo, detail",
    ]);
    const dots = within(slides()).getAllByRole("button", { name: /Go to slide/ });
    expect(dots).toHaveLength(4);
    fireEvent.click(dots[2] as HTMLElement);
    expect(within(slides()).getByText("Slide 3 of 4")).toBeInTheDocument();
    // The wide layout is at the same photo when a tablet is turned.
    expect(badge()).toHaveTextContent("Overhead");
  });

  it("loads the first photo ahead and the others only when needed", () => {
    show();
    const photos = [
      ...document.querySelectorAll<HTMLImageElement>('img[src^="/images/mitti/mug/"]'),
    ];
    expect(photos).toHaveLength(12);
    for (const photo of photos) {
      const isFirst = photo.getAttribute("src") === front;
      expect(photo.getAttribute("fetchpriority")).toBe(isFirst ? "high" : null);
      expect(photo.getAttribute("loading")).toBe(isFirst ? null : "lazy");
    }
  });

  it("shows a product's only photo by itself, with nothing to pick", () => {
    const [photo] = sampleProduct.photos;
    if (!photo) throw new Error("The sample has no photo.");
    render(
      <PrimitivesProvider value={name}>
        <ProductDetail01 product={{ ...sampleProduct, photos: [photo] }} />
      </PrimitivesProvider>,
    );
    expect(screen.getByRole("img", { name: "Kolam Mug, Indigo" })).toHaveAttribute("src", front);
    expect(screen.queryByRole("group", { name: "Photos of Kolam Mug, Indigo" })).toBeNull();
    expect(screen.queryByText("Front")).toBeNull();
  });
});

describe("US-BLK-42 Product page, as an item", () => {
  it("lists what its files use", () =>
    expectUsesMatchImports(
      "product-detail-01",
      ["product-detail-01.tsx", "gallery.tsx", "delivery.tsx", "sample-data.ts"],
      [],
    ));
});
