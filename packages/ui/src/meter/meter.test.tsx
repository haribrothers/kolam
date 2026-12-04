import { eachPrimitive } from "@internal/testing/primitives";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import { implementations, Meter } from ".";
import { meterLevel } from "./styles";

describe.each(eachPrimitive(implementations))("US-CMP-25 Meter (%s)", (primitive) => {
  const wrap = (ui: ReactNode) => <PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>;
  const renderIn = (ui: ReactNode) => render(wrap(ui));
  const indicator = () =>
    document.querySelector("[data-slot=meter-indicator]") as HTMLElement | null;

  it("is a meter named by its label with the value in words", () => {
    renderIn(<Meter value={2.1} max={10} label="Storage" valueText="2.1 of 10 GB" />);
    const meter = screen.getByRole("meter", { name: "Storage" });
    expect(meter).toHaveAttribute("aria-valuenow", "2.1");
    expect(meter).toHaveAttribute("aria-valuetext", "2.1 of 10 GB");
    expect(indicator()?.className).toMatch(/\bbg-success\b/);
    expect(document.querySelector("[data-slot=meter-message]")).toBeNull();
  });

  it('turns warning and says "Nearly full" when the value crosses high', () => {
    const { rerender } = renderIn(<Meter value={7} max={10} high={8} label="Seats" />);
    expect(indicator()?.className).toMatch(/\bbg-success\b/);
    expect(screen.queryByText("Nearly full")).toBeNull();
    rerender(wrap(<Meter value={8} max={10} high={8} label="Seats" />));
    expect(indicator()?.className).toMatch(/\bbg-warning\b/);
    expect(screen.getByText("Nearly full").className).toMatch(/\btext-warning-text\b/);
    expect(screen.getByRole("meter", { name: "Seats" })).toHaveAttribute(
      "aria-valuetext",
      "8 of 10, Nearly full",
    );
  });

  it('uses danger with "Limit reached this month" when full', () => {
    renderIn(
      <Meter
        value={500}
        max={500}
        high={400}
        label="AI generations"
        valueText="500 of 500"
        levelText={{ full: "Limit reached this month" }}
      />,
    );
    expect(indicator()?.className).toMatch(/\bbg-danger\b/);
    expect(screen.getByText("Limit reached this month").className).toMatch(/\btext-danger-text\b/);
    expect(screen.getByRole("meter")).toHaveAttribute(
      "aria-valuetext",
      "500 of 500, Limit reached this month",
    );
  });

  it("is 8 px tall", () => {
    renderIn(<Meter value={4} label="Seats" />);
    expect(indicator()?.parentElement?.className).toMatch(/\bh-2\b/);
  });

  it("has no axe violations", async () => {
    const { container } = renderIn(
      <>
        <Meter value={2.1} max={10} label="Storage" valueText="2.1 of 10 GB" />
        <Meter value={8} max={10} high={8} label="Seats" />
        <Meter value={10} max={10} label="AI generations" />
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-CMP-25 meter levels", () => {
  it("follows the thresholds and the optimum", () => {
    expect(meterLevel({ value: 3, max: 10, high: 8 })).toBe("ok");
    expect(meterLevel({ value: 9, max: 10, high: 8 })).toBe("high");
    expect(meterLevel({ value: 10, max: 10, high: 8 })).toBe("full");
    // More is better: a full battery is fine, a low one is not.
    expect(meterLevel({ value: 100, low: 20, high: 80, optimum: 100 })).toBe("ok");
    expect(meterLevel({ value: 10, low: 20, high: 80, optimum: 100 })).toBe("low");
    // The middle is best.
    expect(meterLevel({ value: 50, low: 20, high: 80, optimum: 50 })).toBe("ok");
    expect(meterLevel({ value: 90, low: 20, high: 80, optimum: 50 })).toBe("high");
  });
});
