import { primitiveNames } from "@internal/testing";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Cta01, type Cta01Props } from "../blocks/cta-01/cta-01";
import { PrimitivesProvider } from "../src/primitives";
import { expectUsesMatchImports } from "./blocks";

describe.each(primitiveNames)("US-BLK-21 Dark call-to-action band (%s)", (name) => {
  const show = (props: Cta01Props = {}) =>
    render(
      <PrimitivesProvider value={name}>
        <Cta01 {...props} />
      </PrimitivesProvider>,
    );

  it("shows the title, the subtitle and two buttons on a band that is dark in every mode", () => {
    const { container } = show();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "Your first dashboard is ten minutes away",
    );
    expect(screen.getByText("Free for up to 3 dashboards. No credit card.")).toBeVisible();
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Start free",
      "Talk to sales",
    ]);
    const band = container.querySelector("[data-slot=cta-01-band]");
    expect(band).toHaveAttribute("data-mode", "dark");
    expect(band).toContainElement(screen.getByRole("heading"));
  });

  it("hides the line art from screen readers and from clicks", () => {
    const { container } = show();
    const art = container.querySelector("[data-slot=cta-01-kolam]");
    expect(art).toHaveAttribute("aria-hidden", "true");
    expect(art).toHaveClass("pointer-events-none");
    expect(art?.querySelector("path")).not.toBeNull();
  });

  it("shows your own content, and nothing you left out", () => {
    show({ title: "Ship invoices faster", primaryAction: { label: "Create one", href: "/new" } });
    expect(screen.getByRole("heading")).toHaveTextContent("Ship invoices faster");
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/new");
    expect(screen.queryByText(/No credit card/)).toBeNull();
  });

  it("has no accessibility violations", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-BLK-21 cta-01 as a registry block", () => {
  it("uses every component it imports and nothing else", () =>
    expectUsesMatchImports("cta-01", ["cta-01.tsx"], []));
});
