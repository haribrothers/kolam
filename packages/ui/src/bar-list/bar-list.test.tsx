import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { BarList, barWidths } from ".";

const traffic = [
  { name: "Organic search", value: 48 },
  { name: "Direct", value: 27 },
  { name: "Referral", value: 16 },
  { name: "Social", value: 9 },
];

describe("US-DATA-11 BarList", () => {
  it("draws the longest bar at full width and the rest to scale", () => {
    expect(barWidths([48, 24, 12])).toEqual([100, 50, 25]);
    expect(barWidths([0, 0])).toEqual([0, 0]);
  });

  it("lists each row's name and value, coloured from chart-1 in turn", () => {
    render(<BarList data={traffic} formatValue={(value) => `${value}%`} />);
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Organic search48%",
      "Direct27%",
      "Referral16%",
      "Social9%",
    ]);
    const bars = [...document.querySelectorAll<HTMLElement>("[data-slot=bar-list-bar]")];
    expect(bars[0]?.style.width).toBe("100%");
    expect(bars[0]?.style.background).toContain("var(--chart-1)");
    expect(bars[3]?.style.background).toContain("var(--chart-4)");
  });

  it("has no axe violations", async () => {
    const { container } = render(<BarList data={traffic} />);
    expect((await axe(container)).violations).toEqual([]);
  });
});
