import { readFile } from "node:fs/promises";
import { primitiveNames } from "@internal/testing";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Hero01, type Hero01Props } from "../blocks/hero-01/hero-01";
import { PrimitivesProvider } from "../src/primitives";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const logos = ["Northwind", "Tidewater", "Brightpath", "Kestrel", "Orbit Freight", "Saffron"];

describe.each(primitiveNames)("US-BLK-15 Centered hero with the kolam dot grid (%s)", (name) => {
  const show = (props: Hero01Props = {}) =>
    render(
      <PrimitivesProvider value={name}>
        <Hero01 {...props} />
      </PrimitivesProvider>,
    );

  it("shows the navigation, the announcement, the headline and the subline", () => {
    show();
    const header = within(screen.getByRole("banner"));
    for (const link of [
      "Lumen",
      "Product",
      "Customers",
      "Pricing",
      "Docs",
      "Sign in",
      "Get started",
    ]) {
      expect(header.getAllByRole("link", { name: link, hidden: true }).length).toBeGreaterThan(0);
    }
    const pill = screen.getByRole("link", {
      name: /^New ?Lumen 2\.0: AI insights for every chart$/,
    });
    expect(pill.querySelector("[data-slot=badge]")).toHaveTextContent("New");
    expect(pill.querySelector("svg")).not.toBeNull();
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent("The metrics your whole team actually reads");
    expect(headings[0]).toHaveClass("display-xl");
    expect(screen.getByText(/^One dashboard for product, revenue and support\./)).toBeVisible();
  });

  it("has one primary button, with an outline one beside it", () => {
    const { container } = show();
    const primary = [...container.querySelectorAll("a, button")].filter((element) =>
      element.classList.contains("bg-primary"),
    );
    expect(primary.map((element) => element.textContent)).toEqual(["Start free trial"]);
    const demo = screen.getByRole("link", { name: "Watch the 2-min demo" });
    expect(demo.className).not.toContain("bg-primary");
    expect(demo.className).toMatch(/\bborder\b/);
  });

  it("hides the drawing from screen readers", () => {
    const { container } = show();
    const drawing = container.querySelector("[data-slot=hero-01-kolam]");
    expect(drawing).toHaveAttribute("aria-hidden", "true");
    expect(drawing?.querySelector("path")).not.toBeNull();
  });

  it("lists six customer names in the muted text colour", () => {
    show();
    const row = screen.getByRole("list", { name: "Customers" });
    expect(row).toHaveClass("text-muted-foreground");
    expect(
      within(row)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(logos);
  });

  it("opens a sheet with every link from the Open menu button", async () => {
    show();
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    const sheet = await screen.findByRole("dialog", { name: "Lumen" });
    expect(
      within(sheet)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Product", "Customers", "Pricing", "Docs", "Sign in", "Get started"]);
  });

  it("shows your own content, and nothing you left out", () => {
    show({
      title: "Ship invoices faster",
      subtitle: "Send, track and reconcile.",
      primaryAction: { label: "Create an invoice", href: "/new" },
    });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Ship invoices faster");
    expect(screen.getByText("Send, track and reconcile.")).toBeVisible();
    expect(screen.getByRole("link", { name: "Create an invoice" })).toHaveAttribute("href", "/new");
    expect(screen.queryByText(/Lumen 2\.0/)).toBeNull();
    expect(screen.queryByRole("link", { name: "Watch the 2-min demo" })).toBeNull();
    expect(screen.queryByRole("list", { name: "Customers" })).toBeNull();
  });

  it("leaves its own header out for a page that has one, and takes a note under the actions", () => {
    show({ header: false, note: "Free for 3 dashboards" });
    expect(screen.queryByRole("banner")).toBeNull();
    expect(screen.queryByRole("button", { name: "Open menu" })).toBeNull();
    const demo = screen.getByRole("link", { name: "Watch the 2-min demo" });
    const note = screen.getByText("Free for 3 dashboards");
    expect(demo.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("has no accessibility violations", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-BLK-15 hero-01 as a registry block", () => {
  it("uses every component it imports and nothing else", async () => {
    const read = (file: string) => readFile(`blocks/hero-01/${file}`, "utf8");
    const item = JSON.parse(await read("item.json")) as { uses: string[]; packages: string[] };
    const source = await read("hero-01.tsx");
    const imported = [...source.matchAll(/from "\.\.\/\.\.\/src\/([a-z-]+)/g)].map((m) => m[1]);
    expect(imported.sort()).toEqual([...item.uses].sort());
    expect(item.packages).toEqual(["@kolamui/motion"]);
  });
});
