import { primitiveNames } from "@internal/testing";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Pricing02, type Pricing02Props } from "../blocks/pricing-02/pricing-02";
import { lumen } from "../blocks/pricing-02/sample-data";
import { PrimitivesProvider } from "../src/primitives";
import { expectUsesMatchImports } from "./blocks";

const plan = (name: string) => {
  const card = document.querySelector<HTMLElement>(`[data-plan="${name}"]`);
  if (!card) throw new Error(`There is no plan ${name}`);
  return card;
};

describe.each(primitiveNames)("US-BLK-19 Pricing tiers with a billing toggle (%s)", (name) => {
  const show = (props: Pricing02Props = {}) =>
    render(
      <PrimitivesProvider value={name}>
        <Pricing02 {...props} />
      </PrimitivesProvider>,
    );

  it("shows the heading, the toggle with its badge, and three plans in order", () => {
    show();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "Simple pricing that grows with you",
    );
    const toggle = screen.getByRole("radiogroup", { name: "Billing" });
    const options = within(toggle).getAllByRole("radio");
    expect(options.map((option) => option.textContent)).toEqual(["Monthly", "YearlySave 20%"]);
    expect(options[1]?.querySelector("[data-slot=badge]")).toHaveTextContent("Save 20%");
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "Starter",
      "Pro",
      "Team",
    ]);
  });

  it("starts on yearly prices, with what a year costs", () => {
    show();
    expect(screen.getByRole("radio", { name: /Yearly/ })).toBeChecked();
    expect(plan("Starter")).toHaveTextContent(/\$0\s*forever/);
    expect(plan("Pro")).toHaveTextContent(/\$39\s*per seat \/ month/);
    expect(plan("Pro")).toHaveTextContent("Billed yearly: $468 per seat.");
    expect(plan("Team")).toHaveTextContent(/\$79\s*per seat \/ month/);
    expect(plan("Team")).toHaveTextContent("Billed yearly: $948 per seat.");
    for (const price of screen.getAllByText(/^\$\d+$/)) expect(price).toHaveClass("tabular-nums");
  });

  it("shows the monthly values of the plans, without the yearly lines, on Monthly", async () => {
    show();
    await userEvent.click(screen.getByRole("radio", { name: "Monthly" }));
    const monthly = Object.fromEntries(lumen.plans.map((entry) => [entry.name, entry.monthly]));
    for (const entry of ["Starter", "Pro", "Team"]) {
      expect(within(plan(entry)).getByText(`$${monthly[entry]}`)).toBeVisible();
    }
    expect(screen.queryByText(/Billed yearly/)).toBeNull();
    expect(screen.getByText("For side projects and trying things out.")).toBeVisible();
  });

  it("makes the highlighted plan the dark card, with the badge and the only accent button", () => {
    show();
    expect(plan("Pro")).toHaveAttribute("data-mode", "dark");
    expect(plan("Starter")).not.toHaveAttribute("data-mode");
    expect(within(plan("Pro")).getByText("Most popular")).toBeVisible();
    const accents = screen
      .getAllByRole("link")
      .filter((link) => link.className.includes("[--primary:var(--accent)]"));
    expect(accents.map((link) => link.textContent)).toEqual(["Start 14-day trial"]);
  });

  it("lists each plan's features with check icons over its button", () => {
    show();
    const actions = { Starter: "Start for free", Pro: "Start 14-day trial", Team: "Contact sales" };
    for (const { name: entry, features } of lumen.plans) {
      const items = within(plan(entry)).getAllByRole("listitem");
      expect(items.map((item) => item.textContent)).toEqual(features);
      for (const item of items) expect(item.querySelector("svg")).not.toBeNull();
      expect(within(plan(entry)).getByRole("link")).toHaveTextContent(
        actions[entry as keyof typeof actions],
      );
    }
  });

  it("lays out two and four plans in as many columns, and shows only what it gets", () => {
    const { container, rerender } = show({ plans: lumen.plans.slice(0, 2) });
    const grid = () => container.querySelector("ul");
    expect(grid()).toHaveClass("lg:grid-cols-2");
    expect(screen.queryByText("Simple pricing that grows with you")).toBeNull();
    expect(screen.queryByText("Save 20%")).toBeNull();
    const four = [...lumen.plans, { ...lumen.plans[0], name: "Enterprise" }] as typeof lumen.plans;
    rerender(
      <Pricing02
        plans={four}
        title="Pricing"
        link={{ label: "Compare all features", href: "/compare" }}
      />,
    );
    expect(grid()).toHaveClass("lg:grid-cols-4");
    expect(screen.getByRole("link", { name: "Compare all features" })).toHaveAttribute(
      "href",
      "/compare",
    );
  });

  it("has no accessibility violations", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-BLK-19 pricing-02 as a registry block", () => {
  it("uses every component it imports and nothing else", () =>
    expectUsesMatchImports("pricing-02", ["pricing-02.tsx"], []));
});
