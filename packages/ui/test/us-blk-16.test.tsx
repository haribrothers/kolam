import { readFile } from "node:fs/promises";
import { primitiveNames } from "@internal/testing";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Hero02, type Hero02Props } from "../blocks/hero-02/hero-02";
import { PrimitivesProvider } from "../src/primitives";

describe.each(primitiveNames)("US-BLK-16 Split hero with a product shot (%s)", (name) => {
  const show = (props: Hero02Props = {}) =>
    render(
      <PrimitivesProvider value={name}>
        <Hero02 {...props} />
      </PrimitivesProvider>,
    );

  it("puts the headline and actions first, and the product shot after them", () => {
    show();
    const headline = screen.getByRole("heading", { level: 1 });
    expect(headline).toHaveTextContent("See every metric your team cares about, in one place");
    const action = screen.getByRole("link", { name: "Start free trial" });
    const shot = screen.getByRole("img", { name: "Lumen dashboard preview" });
    expect(headline.compareDocumentPosition(action)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(action.compareDocumentPosition(shot)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("shows three stat cards above an area chart", () => {
    show();
    const shot = screen.getByRole("img", { name: "Lumen dashboard preview" });
    const cards = [...shot.querySelectorAll("[data-slot=stat-card]")];
    expect(cards.map((card) => card.textContent)).toEqual([
      expect.stringMatching(/MRR.*\$84\.2k.*\+6\.1%/),
      expect.stringMatching(/Active users.*12,480.*\+3\.4%/),
      expect.stringMatching(/Net revenue retention.*118%.*\+2 pts/),
    ]);
    const chart = shot.querySelector("[data-slot=chart]");
    expect(chart).not.toBeNull();
    expect(cards[2]?.compareDocumentPosition(chart as Element)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("is one image to a screen reader, with its parts hidden and out of the tab order", () => {
    show();
    const images = screen.getAllByRole("img");
    expect(images).toHaveLength(1);
    expect(images[0]).toHaveAccessibleName("Lumen dashboard preview");
    expect(images[0]?.children).toHaveLength(1);
    expect(images[0]?.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(images[0]?.firstElementChild).toHaveAttribute("inert");
  });

  it("shows four overlapping avatars and who trusts the product", () => {
    const { container } = show();
    const group = container.querySelector("[data-slot=avatar-group]");
    expect(group?.querySelectorAll("[data-slot=avatar]")).toHaveLength(4);
    expect(screen.getByText("Trusted by 2,400 teams · 4.9 on G2")).toBeVisible();
  });

  it("shows your own content, and nothing you left out", () => {
    show({ title: "Ship invoices faster" });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Ship invoices faster");
    expect(screen.queryByText(/Trusted by/)).toBeNull();
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });

  it("has no accessibility violations", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-BLK-16 hero-02 as a registry block", () => {
  it("uses every component it imports and nothing else", async () => {
    const read = (file: string) => readFile(`blocks/hero-02/${file}`, "utf8");
    const item = JSON.parse(await read("item.json")) as { uses: string[]; packages: string[] };
    const source = await read("hero-02.tsx");
    const imported = [...source.matchAll(/from "\.\.\/\.\.\/src\/([a-z-]+)/g)].map((m) => m[1]);
    expect(imported.sort()).toEqual([...item.uses].sort());
    expect(item.packages).toEqual(["@kolamui/motion"]);
  });
});
