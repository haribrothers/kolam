import { primitiveNames } from "@internal/testing";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { lumen } from "../blocks/testimonials-01/sample-data";
import {
  Testimonials01,
  type Testimonials01Props,
} from "../blocks/testimonials-01/testimonials-01";
import { PrimitivesProvider } from "../src/primitives";
import { expectUsesMatchImports } from "./blocks";

describe.each(primitiveNames)("US-BLK-20 Testimonial cards with a logo row (%s)", (name) => {
  const show = (props: Testimonials01Props = {}) =>
    render(
      <PrimitivesProvider value={name}>
        <Testimonials01 {...props} />
      </PrimitivesProvider>,
    );

  it("shows three cards, each with five stars, a quote, an avatar, a name and a role", () => {
    const { container } = show();
    const cards = [...container.querySelectorAll<HTMLElement>("[data-slot=card]")];
    expect(cards).toHaveLength(3);
    for (const [index, card] of cards.entries()) {
      const {
        quote,
        name: who,
        role,
      } = lumen.testimonials[index] as (typeof lumen.testimonials)[0];
      expect(card.querySelectorAll("svg[data-filled]")).toHaveLength(5);
      expect(card.querySelector("blockquote")).toHaveTextContent(`“${quote}”`);
      expect(card.querySelector("[data-slot=avatar]")).not.toBeNull();
      expect(card.querySelector("cite")).toHaveTextContent(who);
      expect(card).toHaveTextContent(role);
    }
    expect(cards[0]).toHaveTextContent("Ana Ribeiro");
    expect(cards[0]).toHaveTextContent("VP Engineering, Northwind Labs");
  });

  it("reads the stars once per card, as Rated 5 out of 5", () => {
    show();
    const stars = screen.getAllByRole("img");
    expect(stars).toHaveLength(3);
    for (const rating of stars) {
      expect(rating).toHaveAccessibleName("Rated 5 out of 5");
      expect(within(rating).queryAllByRole("img")).toHaveLength(0);
      expect(rating).toHaveClass("text-chart-4");
    }
  });

  it("names six customers after Used by product teams at, in the muted text colour", () => {
    show();
    const row = screen.getByRole("list", { name: "Customers" });
    expect(screen.getByText("Used by product teams at")).toBeVisible();
    expect(row.parentElement).toHaveClass("text-muted-foreground");
    expect(
      within(row)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual([
      "Northwind",
      "Tidewater",
      "Brightpath",
      "Kestrel Bank",
      "Orbit Freight",
      "Saffron Health",
    ]);
  });

  it("hides the stars of a card without a rating, and what you leave out", () => {
    show({ testimonials: [{ quote: "It works.", name: "Mira Das", role: "Owner, Mitti" }] });
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByText("Mira Das")).toBeVisible();
    expect(screen.queryByRole("list", { name: "Customers" })).toBeNull();
  });

  it("has no accessibility violations", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-BLK-20 testimonials-01 as a registry block", () => {
  it("uses every component it imports and nothing else", () =>
    expectUsesMatchImports("testimonials-01", ["testimonials-01.tsx"], []));
});
