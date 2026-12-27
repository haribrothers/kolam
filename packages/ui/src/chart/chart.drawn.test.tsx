import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Chart, DonutChart } from ".";

const days = [2460, 2630, 2550, 3581].map((value, i) => ({
  at: `Nov ${26 + i}`,
  now: value,
  before: value - 200,
}));
const money = (value: number) => `$${value.toLocaleString("en-US")}`;
const series = [
  { key: "now", label: "This period" },
  { key: "before", label: "Previous", dashed: true },
];

const revenue = (props: Partial<Parameters<typeof Chart>[0]> = {}) => (
  <Chart
    title="Revenue"
    description="Revenue by day"
    data={days}
    index="at"
    series={series}
    formatValue={money}
    {...props}
  />
);

// jsdom has no layout, so every element says it is 600 × 300 px and the chart draws itself.
beforeEach(() => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 600, 300));
  vi.stubGlobal("matchMedia", (media: string) => ({
    // Reduced motion, so the marks are drawn at once.
    matches: media.includes("reduced-motion"),
    media,
    addEventListener() {},
    removeEventListener() {},
  }));
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("US-BLK-33 what the dashboard needs from the charts", () => {
  it("draws a dashed series as a line with no fill in the neutral colour, and leaves a hidden one out", () => {
    const { container, rerender } = render(revenue());
    const lines = () => [...container.querySelectorAll(".recharts-area-curve")];
    expect(lines().map((line) => line.getAttribute("stroke"))).toEqual([
      "var(--chart-1)",
      "var(--chart-other)",
    ]);
    expect(lines().map((line) => line.getAttribute("stroke-dasharray"))).toEqual([null, "4 4"]);
    const fills = [...container.querySelectorAll(".recharts-area-area")];
    expect(fills.map((area) => area.getAttribute("fill"))).toEqual([
      expect.stringMatching(/^url\(/),
      "none",
    ]);
    rerender(revenue({ hidden: ["before"] }));
    expect(lines()).toHaveLength(1);
  });

  it("labels the points at the positions listed", () => {
    const { container } = render(revenue({ ticks: [0, 3] }));
    const labels = [...container.querySelectorAll(".recharts-xAxis-tick-labels text")];
    // The chart writes each word on its own, so the spaces aren't in the text.
    expect(labels.map((label) => label.textContent)).toEqual(["Nov26", "Nov29"]);
  });

  it("shows the tooltip of a point marked from the keyboard, until the chart loses focus", async () => {
    const { container } = render(revenue());
    const chart = screen.getByRole("img", { name: "Revenue by day" });
    expect(container.querySelector("[data-slot=chart-tooltip]")).toBeNull();
    fireEvent.keyDown(chart, { key: "End" });
    const tooltip = await waitFor(() => {
      const found = container.querySelector("[data-slot=chart-tooltip]");
      if (!found) throw new Error("There is no tooltip yet.");
      return found;
    });
    expect(tooltip).toHaveTextContent("Nov 29This period$3,581Previous$3,381");
    fireEvent.blur(chart);
    expect(container.querySelector("[data-slot=chart-tooltip]")).toBeNull();
  });

  it("writes each category's value in the legend, and names the values in the tooltip", () => {
    const { container } = render(
      <DonutChart
        title="Revenue by plan"
        data={[
          { name: "Pro", value: 48842 },
          { name: "Team", value: 28631 },
          { name: "Starter", value: 6737 },
        ]}
        formatValue={money}
        valueLabel="Revenue"
        legendValues
      />,
    );
    const rows = [...container.querySelectorAll("li")];
    expect(rows.map((row) => row.textContent)).toEqual([
      "Pro$48,84258%",
      "Team$28,63134%",
      "Starter$6,7378%",
    ]);
    fireEvent.focus(rows[0] as HTMLElement);
    expect(container.querySelector("[data-slot=chart-tooltip]")).toHaveTextContent(
      "ProShare58.0%Revenue$48,842",
    );
  });

  it("renders on a server, where there is no window", () => {
    vi.stubGlobal("window", undefined);
    const html = renderToString(revenue());
    vi.unstubAllGlobals();
    expect(html).toContain('aria-label="Revenue by day"');
  });
});
