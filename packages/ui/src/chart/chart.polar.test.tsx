import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Chart, DonutChart, RadarChart, RadialChart } from ".";

const usage = [
  { area: "Dashboards", pro: 82, business: 90 },
  { area: "Reports", pro: 64, business: 78 },
  { area: "API", pro: 31, business: 74 },
];
const twoSeries = [
  { key: "pro", label: "Pro" },
  { key: "business", label: "Business" },
];
const percentOf = (value: number) => `${value}%`;

const live = (element: HTMLElement) =>
  element.closest("[data-slot]")?.querySelector("[aria-live=polite]");

describe("US-DATA-30 radar chart", () => {
  it("is a focusable image whose arrow keys read every series at the marked axis", () => {
    render(
      <RadarChart
        data={usage}
        index="area"
        series={twoSeries}
        title="Feature use"
        description="Feature use by plan"
        formatValue={percentOf}
      />,
    );
    const chart = screen.getByRole("img", { name: "Feature use by plan" });
    expect(chart).toHaveAttribute("tabindex", "0");
    fireEvent.keyDown(chart, { key: "Home" });
    expect(live(chart)).toHaveTextContent("Dashboards, Pro 82%, Business 90%");
    fireEvent.keyDown(chart, { key: "ArrowRight" });
    expect(live(chart)).toHaveTextContent("Reports, Pro 64%, Business 78%");
    fireEvent.keyDown(chart, { key: "End" });
    expect(live(chart)).toHaveTextContent("API, Pro 31%, Business 74%");
  });

  it("names its series in a legend when there are several", () => {
    render(
      <RadarChart
        data={usage}
        index="area"
        series={twoSeries}
        title="Feature use"
        description="Feature use by plan"
      />,
    );
    const legend = screen.getByRole("list");
    expect(
      within(legend)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual(["Pro", "Business"]);
  });

  it("shows the same data as a table named by the title", () => {
    render(
      <RadarChart
        data={usage}
        index="area"
        series={twoSeries}
        title="Feature use"
        formatValue={percentOf}
        view="table"
      />,
    );
    const table = screen.getByRole("table", { name: "Feature use" });
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(4);
    expect(rows[3]).toHaveTextContent("API31%74%");
  });
});

describe("US-DATA-30 radial chart", () => {
  it("shows a single ring's progress in the centre and reads it with the arrow keys", () => {
    render(
      <RadialChart
        title="Seats used"
        description="180 of 250 seats used"
        data={[{ name: "Seats", value: 180, max: 250 }]}
        totalLabel="180 of 250 seats"
      />,
    );
    const chart = screen.getByRole("img", { name: "180 of 250 seats used" });
    expect(chart.closest("[data-slot=radial-chart]")).toHaveTextContent("72%");
    fireEvent.keyDown(chart, { key: "ArrowRight" });
    expect(live(chart)).toHaveTextContent("Seats, 72%, 180 of 250");
  });

  it("splits a half ring into shares of the total, listed in its legend", () => {
    render(
      <RadialChart
        variant="half"
        title="Sign-ups by plan"
        description="Sign-ups by plan"
        data={[
          { name: "Free", value: 620 },
          { name: "Pro", value: 280 },
          { name: "Team", value: 100 },
        ]}
        total="1,000"
        totalLabel="sign-ups"
      />,
    );
    const root = screen.getByRole("img").closest("[data-slot=radial-chart]") as HTMLElement;
    expect(root).toHaveTextContent("1,000");
    expect(root).toHaveTextContent("Free 62%");
    expect(root).toHaveTextContent("Team 10%");
  });

  it("reports a value over its goal as more than 100% in the table", () => {
    render(
      <RadialChart
        title="Goals"
        data={[
          { name: "Activation", value: 120 },
          { name: "Retention", value: 64 },
        ]}
        view="table"
      />,
    );
    const table = screen.getByRole("table", { name: "Goals" });
    expect(within(table).getAllByRole("row")[1]).toHaveTextContent("Activation120%120100");
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <div>
        <RadialChart
          title="Goals"
          description="Three goals"
          data={[
            { name: "Activation", value: 86 },
            { name: "Retention", value: 64 },
            { name: "Expansion", value: 41 },
          ]}
        />
        <RadarChart
          data={usage}
          index="area"
          series={twoSeries}
          title="Feature use"
          description="Feature use by plan"
        />
      </div>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-DATA-29 chart options", () => {
  it("reads a donut's segments with the arrow keys on the focused ring", () => {
    render(
      <DonutChart
        title="Plans"
        description="Customers by plan"
        data={[
          { name: "Free", value: 50 },
          { name: "Pro", value: 30 },
          { name: "Team", value: 20 },
        ]}
        legend="bottom"
      />,
    );
    const ring = screen.getByRole("img", { name: "Customers by plan" });
    fireEvent.keyDown(ring, { key: "Home" });
    expect(live(ring)).toHaveTextContent("Free, 50%, 50");
    fireEvent.keyDown(ring, { key: "ArrowRight" });
    expect(live(ring)).toHaveTextContent("Pro, 30%, 30");
  });

  it("shows the active slice's share in the centre when lift is set", () => {
    render(
      <DonutChart
        title="Plans"
        description="Customers by plan"
        data={[
          { name: "Free", value: 60 },
          { name: "Pro", value: 40 },
        ]}
        lift
        defaultActive="Pro"
        total="100"
      />,
    );
    const root = screen.getByRole("img").closest("[data-slot=donut-chart]") as HTMLElement;
    expect(root).toHaveTextContent("40%");
    expect(root).toHaveTextContent("Pro");
  });

  it("puts a horizontal bar chart's categories in the table's first column", () => {
    render(
      <Chart
        type="bar"
        orientation="horizontal"
        title="Sources"
        data={[
          { source: "Search", visits: 48 },
          { source: "Direct", visits: 27 },
        ]}
        index="source"
        series={[{ key: "visits", label: "Visits" }]}
        view="table"
      />,
    );
    const rows = within(screen.getByRole("table", { name: "Sources" })).getAllByRole("row");
    expect(rows[1]).toHaveTextContent("Search48");
  });

  it("describes a chart with negative values by its highest and lowest", () => {
    render(
      <Chart
        type="bar"
        title="Net revenue"
        data={[
          { month: "Jan", net: 2400 },
          { month: "Feb", net: -1800 },
        ]}
        index="month"
        series={[{ key: "net", label: "Net" }]}
        stacked
      />,
    );
    expect(screen.getByRole("img").getAttribute("aria-label")).toMatch(/-1,800|−1,800/);
  });
});
