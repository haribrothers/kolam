import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { deltaTone, StatCard } from ".";

const money = (value: number) => `$${Math.round(value).toLocaleString("en-US")}`;
const card = () => document.querySelector("[data-slot=stat-card]") as HTMLElement;
const delta = () => document.querySelector("[data-slot=stat-card-delta]") as HTMLElement;

describe("US-DATA-09 StatCard", () => {
  it("leads with the label, the value in the display style and the change", () => {
    render(
      <StatCard
        label="Revenue"
        value={52480}
        format={money}
        delta={11.2}
        deltaText="11.2%"
        deltaLabel="vs last year"
      />,
    );
    expect(screen.getByText("Revenue")).toBeInTheDocument();
    const value = document.querySelector("[data-slot=stat-card-value]") as HTMLElement;
    expect(value).toHaveTextContent("$52,480");
    expect(value.className).toMatch(/\bdisplay\b/);
    expect(delta()).toHaveTextContent("Good: 11.2%");
    expect(delta().className).toMatch(/bg-success-subtle/);
    expect(delta().querySelector("svg")).not.toBeNull();
    expect(screen.getByText("vs last year")).toBeInTheDocument();
  });

  it("styles a rise as bad when down is the good direction", () => {
    expect(deltaTone(0.3, "down")).toBe("bad");
    expect(deltaTone(0.4, "up")).toBe("good");
    expect(deltaTone(-0.4, "up")).toBe("bad");
    expect(deltaTone(0, "up")).toBe("neutral");
    render(
      <StatCard
        label="Churn"
        value={2.1}
        delta={0.3}
        deltaText="+0.3 pts"
        goodDirection="down"
        deltaStyle="text"
      />,
    );
    expect(delta().className).toMatch(/text-danger-text/);
    expect(delta()).toHaveTextContent("Bad: +0.3 pts");
  });

  it("shows a change of 0 as a neutral 0% with no arrow", () => {
    render(<StatCard label="Seats" value={64} delta={0} deltaText="+0%" />);
    expect(delta()).toHaveTextContent("0%");
    expect(delta().className).toMatch(/bg-muted/);
    expect(delta().querySelector("svg")).toBeNull();
  });

  it("follows the layout style: border and radius-xl when flat, radius-3xl and no border inset", () => {
    render(<StatCard label="Revenue" value={1} />);
    expect(card().className).toMatch(/rounded-xl/);
    expect(card().className).toMatch(/\bborder\b/);
    expect(card().className).toMatch(/inset:rounded-3xl/);
    expect(card().className).toMatch(/inset:border-0/);
    expect(card().className).not.toMatch(/shadow/);
  });

  it("draws the glow variant dark", () => {
    render(<StatCard label="Active users" value={8412} variant="glow" />);
    expect(card()).toHaveAttribute("data-mode", "dark");
    expect(card()).toHaveAttribute("data-variant", "glow");
  });

  it("shows the display text in place of the value while it is set", () => {
    render(<StatCard label="Revenue" value={52480} format={money} display="$38,200" />);
    expect(document.querySelector("[data-slot=stat-card-value]")).toHaveTextContent("$38,200");
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <StatCard label="Revenue" value={52480} format={money} delta={11.2} deltaText="11.2%" />,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
