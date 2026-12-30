import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  Chart,
  ChartTable,
  chartColor,
  DonutChart,
  describeChart,
  foldOther,
  nextIndex,
  RadialChart,
  Sparkline,
} from ".";

afterEach(() => vi.restoreAllMocks());

const months = ["Jan", "Feb", "Mar", "Apr"].map((month, i) => ({
  month,
  revenue: [18200, 21400, 52480, 30100][i] as number,
  costs: [9000, 9100, 9800, 9900][i] as number,
}));
const money = (value: number) => `$${value.toLocaleString("en-US")}`;

describe("US-DATA-10 Chart keyboard and headline", () => {
  it("moves the marked point by one with Left and Right, and jumps with Home and End", () => {
    expect(nextIndex("ArrowLeft", 5, 12)).toBe(4);
    expect(nextIndex("ArrowRight", 5, 12)).toBe(6);
    expect(nextIndex("ArrowRight", 11, 12)).toBe(11);
    expect(nextIndex("ArrowLeft", 0, 12)).toBe(0);
    expect(nextIndex("Home", 5, 12)).toBe(0);
    expect(nextIndex("End", 5, 12)).toBe(11);
    // From no mark, Left starts next to the last point.
    expect(nextIndex("ArrowLeft", null, 12)).toBe(10);
    expect(nextIndex("Tab", 3, 12)).toBe(3);
    expect(nextIndex("Home", null, 0)).toBeNull();
  });

  it("is a focusable image that reports the marked point and announces it politely", () => {
    const onActive = vi.fn();
    render(
      <Chart
        title="Revenue"
        description="Revenue by month"
        data={months}
        index="month"
        series={[{ key: "revenue", label: "Revenue" }]}
        formatValue={money}
        onActiveIndexChange={onActive}
        announce={(i) => `${months[i]?.month} 2026, ${money(months[i]?.revenue ?? 0)}`}
      />,
    );
    const chart = screen.getByRole("img", { name: "Revenue by month" });
    expect(chart).toHaveAttribute("tabindex", "0");
    fireEvent.keyDown(chart, { key: "Home" });
    expect(onActive).toHaveBeenLastCalledWith(0);
    fireEvent.keyDown(chart, { key: "ArrowRight" });
    expect(onActive).toHaveBeenLastCalledWith(1);
    fireEvent.keyDown(chart, { key: "End" });
    expect(onActive).toHaveBeenLastCalledWith(3);
    const live = chart.parentElement?.querySelector("[aria-live=polite]");
    expect(live).toHaveTextContent("Apr 2026, $30,100");
  });
});

describe("US-DATA-13 chart tokens", () => {
  it("gives series slots 1 to 5 the chart tokens, and anything later Other", () => {
    expect([1, 2, 3, 4, 5, 6].map(chartColor)).toEqual([
      "var(--chart-1)",
      "var(--chart-2)",
      "var(--chart-3)",
      "var(--chart-4)",
      "var(--chart-5)",
      "var(--chart-other)",
    ]);
  });

  const channels = months.map((datum, i) => ({
    ...datum,
    refunds: [400, 380, 520, 610][i] as number,
    fees: [120, 130, 125, 140][i] as number,
  }));
  const four = [
    { key: "revenue", label: "Revenue" },
    { key: "costs", label: "Costs" },
    { key: "refunds", label: "Refunds" },
    { key: "fees", label: "Fees" },
  ];

  it.each(["line", "area"] as const)(
    "names each of 4 or more %s series in a legend with its latest value, so --chart-4 never stands alone",
    async (type) => {
      const { container } = render(
        <Chart
          type={type}
          title="Money"
          description="Money by month"
          data={channels}
          index="month"
          series={four}
          formatValue={money}
        />,
      );
      const legend = screen.getByRole("list", { name: "Money, latest values" });
      const rows = within(legend).getAllByRole("listitem");
      expect(rows.map((row) => row.textContent)).toEqual([
        "Revenue$30,100",
        "Costs$9,900",
        "Refunds$610",
        "Fees$140",
      ]);
      expect(rows[3]?.querySelector("span")?.getAttribute("style")).toContain("var(--chart-4)");
      expect((await axe(container)).violations).toEqual([]);
    },
  );

  it("shows no legend for up to three series, or when hiding one leaves three", () => {
    const { rerender } = render(
      <Chart
        type="line"
        title="Money"
        description="Money by month"
        data={channels}
        index="month"
        series={four.slice(0, 3)}
      />,
    );
    expect(screen.queryByRole("list")).toBeNull();
    rerender(
      <Chart
        type="line"
        title="Money"
        description="Money by month"
        data={channels}
        index="month"
        series={four}
        hidden={["fees"]}
      />,
    );
    expect(screen.queryByRole("list")).toBeNull();
  });
});

describe("US-DATA-11 donut and fold", () => {
  const plans = [
    { name: "Free", value: 668 },
    { name: "Pro", value: 398 },
    { name: "Team", value: 154 },
    { name: "Business", value: 64 },
  ];

  it("folds categories from the sixth on into Other", () => {
    const six = [1, 2, 3, 4, 5, 6, 7].map((n) => ({ name: `C${n}`, value: n }));
    expect(foldOther(six)).toEqual([...six.slice(0, 5), { name: "Other", value: 13 }]);
    expect(foldOther(plans)).toBe(plans);
  });

  it("lists the shares in order in the legend and names the donut after them", () => {
    render(<DonutChart title="Customers by plan" data={plans} totalLabel="customers" />);
    expect(
      screen.getByRole("img", {
        name: "Customers by plan: Free 52%, Pro 31%, Team 12%, Business 5%",
      }),
    ).toBeInTheDocument();
    const legend = document.querySelectorAll("[data-slot=donut-chart] li");
    expect([...legend].map((row) => row.textContent)).toEqual([
      "Free52%",
      "Pro31%",
      "Team12%",
      "Business5%",
    ]);
  });

  it("dims the other legend rows when one is focused", () => {
    render(<DonutChart title="Customers by plan" data={plans} totalLabel="customers" />);
    const rows = [...document.querySelectorAll<HTMLElement>("[data-slot=donut-chart] li")];
    fireEvent.focus(rows[1] as HTMLElement);
    expect(rows.map((row) => row.hasAttribute("data-dimmed"))).toEqual([true, false, true, true]);
  });
});

describe("US-DATA-14 text alternatives and the table view", () => {
  it("describes a chart with no description by its highest and lowest values", () => {
    expect(
      describeChart(
        "Revenue",
        [
          { label: "January", value: 18200 },
          { label: "August", value: 38200 },
          { label: "December", value: 52480 },
        ],
        money,
      ),
    ).toBe("Revenue, highest $52,480 in December, lowest $18,200 in January");
  });

  it("warns in development when a chart has no description", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Chart
        title="Revenue"
        data={months}
        index="month"
        series={[{ key: "revenue", label: "Revenue" }]}
        formatValue={money}
      />,
    );
    expect(warn).toHaveBeenCalledWith("Chart needs a description for screen readers.");
    expect(
      screen.getByRole("img", { name: "Revenue, highest $52,480 in Mar, lowest $18,200 in Jan" }),
    ).toBeInTheDocument();
  });

  it("shows the same data as a table with a caption naming the chart", () => {
    render(
      <Chart
        title="Revenue"
        description="Revenue by month"
        data={months}
        index="month"
        series={[
          { key: "revenue", label: "Revenue" },
          { key: "costs", label: "Costs" },
        ]}
        formatValue={money}
        view="table"
      />,
    );
    const table = screen.getByRole("table", { name: "Revenue" });
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(5);
    expect(
      within(rows[1] as HTMLElement)
        .getAllByRole("cell")
        .map((c) => c.textContent),
    ).toEqual(["Jan", "$18,200", "$9,000"]);
  });

  it("names a sparkline after its trend sentence", () => {
    render(<Sparkline data={[3, 4, 6]} color={2} label="Sign-ups trending up" />);
    expect(screen.getByRole("img", { name: "Sign-ups trending up" })).toBeInTheDocument();
  });

  it("has no axe violations in chart or table view", async () => {
    const { container } = render(
      <>
        <Chart
          title="Revenue"
          description="Revenue by month"
          data={months}
          index="month"
          series={[{ key: "revenue", label: "Revenue" }]}
        />
        <ChartTable title="Revenue" columns={["Month", "Revenue"]} rows={[["Jan", "$18,200"]]} />
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("The total of a half ring", () => {
  it("is written the same way on the server as in the browser's first render", () => {
    const written = vi.spyOn(Number.prototype, "toLocaleString");
    const html = renderToString(
      <RadialChart
        title="Storage"
        description="Storage used"
        variant="half"
        data={[
          { name: "Photos", value: 371_000 },
          { name: "Mail", value: 580 },
        ]}
      />,
    );
    expect(html).toContain("371,580");
    expect(written.mock.calls.every(([locale]) => locale === "en-US")).toBe(true);
    written.mockRestore();
  });
});
