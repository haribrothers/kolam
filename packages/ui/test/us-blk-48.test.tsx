import { primitiveNames } from "@internal/testing";
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { routes } from "../templates/landing/vite/routes";
import { itemsOf, openTemplate } from "./template-app";

const plan = (name: string) =>
  screen.getByRole("heading", { name, level: 3 }).closest("li, article, [data-slot=card]");

describe.each(primitiveNames)("US-BLK-48 Landing page (%s)", (primitives) => {
  it("shows its sections in order, from the header to the footer", () => {
    openTemplate(routes, "/", primitives);
    const parts = [
      screen.getByRole("banner"),
      screen.getByRole("heading", { level: 1 }),
      screen.getByRole("img", { name: /^The Lumen overview/ }),
      screen.getByText("2,400 teams use Lumen, including"),
      screen.getByText("FEATURES", { ignore: "a" }),
      screen.getByText(/We replaced three tools and a spreadsheet/),
      screen.getByText("PRICING"),
      screen.getByRole("heading", { name: "Your first dashboard is ten minutes away" }),
      screen.getByRole("contentinfo"),
    ];
    for (const [i, part] of parts.slice(1).entries()) {
      const before = parts[i] as HTMLElement;
      expect(before.compareDocumentPosition(part) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it("opens with the headline, both actions and what is free", () => {
    openTemplate(routes, "/", primitives);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "The metrics your whole team actually reads",
    );
    expect(screen.getByRole("link", { name: "Start free trial" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Watch the 2-min demo" })).toHaveAttribute(
      "href",
      "#demo",
    );
    expect(screen.getByText("Free for 3 dashboards · No card needed")).toBeVisible();
  });

  it("shows six features, each with an icon, a title and a text", () => {
    const { container } = openTemplate(routes, "/", primitives);
    const features = within(container.querySelector("#features") as HTMLElement);
    const titles = features.getAllByRole("heading", { level: 3 });
    expect(titles.map((title) => title.textContent)).toEqual([
      "Set up in ten minutes",
      "Explains the numbers",
      "Live, not nightly",
      "Private by default",
      "Share without screenshots",
      "Keyboard first",
    ]);
    for (const cell of features.getAllByRole("listitem")) {
      expect(cell.querySelector("svg")).not.toBeNull();
      expect(cell.querySelector("p")?.textContent).toMatch(/\w+ \w+/);
    }
  });

  it("shows three plans and where to compare them", () => {
    openTemplate(routes, "/", primitives);
    expect(plan("Starter")).not.toBeNull();
    expect(plan("Pro")).toHaveTextContent("Billed yearly. 14-day free trial.");
    expect(plan("Team")).not.toBeNull();
    const compare = screen.getByRole("link", { name: "Compare all features" });
    expect(compare.querySelector("svg")).not.toBeNull();
  });

  it.each(["light", "dark"])("has no accessibility violations in %s", async (mode) => {
    document.documentElement.setAttribute("data-mode", mode);
    const { container } = openTemplate(routes, "/", primitives);
    expect((await axe(container)).violations).toEqual([]);
    document.documentElement.removeAttribute("data-mode");
  });
});

describe("US-BLK-48 What the landing page installs", () => {
  it("has no item that needs a licence, however deep", () => {
    const items = itemsOf("landing");
    expect([...items.keys()]).toEqual(
      expect.arrayContaining([
        "hero-01",
        "features-02",
        "testimonials-01",
        "pricing-02",
        "cta-01",
        "footer-02",
      ]),
    );
    expect([...items.keys()]).not.toContain("bento-01");
    for (const [name, item] of items) {
      expect(item.tier ?? item.meta?.tier ?? "free", name).toBe("free");
    }
  });
});
