import { primitiveNames } from "@internal/testing";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Dashboard01, type Dashboard01Props } from "../blocks/dashboard-01/dashboard-01";
import { axisTicks, overviewCsv, pointLabel, rangeFromSearch } from "../blocks/dashboard-01/format";
import { ranges, sampleData } from "../blocks/dashboard-01/sample-data";
import { PrimitivesProvider } from "../src/primitives";
import { expectUsesMatchImports } from "./blocks";

afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

const card = (label: string) => {
  const found = [...document.querySelectorAll<HTMLElement>("[data-slot=stat-card]")].find(
    (el) => el.querySelector("p")?.textContent === label,
  );
  if (!found) throw new Error(`There is no card for ${label}.`);
  return found;
};
const part = (label: string, slot: string) =>
  card(label).querySelector<HTMLElement>(`[data-slot=stat-card-${slot}]`);
const texts = (label: string) =>
  ["value", "delta", "delta-label"].map((slot) =>
    part(label, slot)?.textContent?.replace(/^(Good|Bad): /, ""),
  );

describe.each(primitiveNames)("US-BLK-32 Dashboard numbers for a range (%s)", (name) => {
  const block = (props: Dashboard01Props = {}) => (
    <PrimitivesProvider value={name}>
      <Dashboard01 {...props} />
    </PrimitivesProvider>
  );
  const pick = (range: string) => userEvent.click(screen.getByRole("radio", { name: range }));

  it("has Overview, the four ranges with 30d picked, Compare on and Export", () => {
    render(block());
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Overview");
    const group = screen.getByRole("radiogroup", { name: "Range" });
    const options = within(group).getAllByRole("radio");
    expect(options.map((option) => option.textContent)).toEqual(["7d", "30d", "90d", "12m"]);
    expect(options.map((option) => option.getAttribute("aria-checked"))).toEqual([
      "false",
      "true",
      "false",
      "false",
    ]);
    expect(screen.getByRole("switch", { name: "Compare" })).toBeChecked();
    expect(screen.getByRole("button", { name: "Export" })).toBeEnabled();
  });

  it("shows the four numbers with their change, the period they compare with and a sparkline", () => {
    render(block());
    const vs = "vs previous 30 days";
    expect(texts("Revenue")).toEqual(["$84,210", "+6.1%", vs]);
    expect(texts("New customers")).toEqual(["312", "+12%", vs]);
    expect(texts("Churn")).toEqual(["1.8%", "−0.3 pts", vs]);
    expect(texts("Active users")).toEqual(["12,480", "+3.4%", vs]);
    expect(within(card("Churn")).getByRole("img", { name: "Churn trending down" })).toBeVisible();
    for (const label of ["Revenue", "New customers", "Active users"]) {
      expect(within(card(label)).getByRole("img", { name: `${label} trending up` })).toBeVisible();
    }
  });

  it("marks a good change as success and a bad one as danger, so falling churn is good", async () => {
    render(block());
    const tone = (label: string) =>
      /bg-(success|danger)-subtle/.exec(part(label, "delta")?.className ?? "")?.[1];
    expect(["Revenue", "New customers", "Churn", "Active users"].map(tone)).toEqual([
      "success",
      "success",
      "success",
      "success",
    ]);
    // Over the year, churn rose.
    await pick("12m");
    expect(part("Churn", "delta")).toHaveTextContent("+1.4 pts");
    expect(tone("Churn")).toBe("danger");
  });

  it("changes every number, the chart and the label together, and keeps the range in the address", async () => {
    window.history.replaceState(null, "", "/?tab=main");
    const onRangeChange = vi.fn();
    render(block({ onRangeChange }));
    const before = ["Revenue", "New customers", "Churn", "Active users"].map(texts);
    expect(screen.getByRole("img", { name: /Oct 31 to Nov 29, \$84,210/ })).toBeInTheDocument();
    await pick("7d");
    const after = ["Revenue", "New customers", "Churn", "Active users"].map(texts);
    for (const [i, texts7d] of after.entries()) {
      expect(texts7d[0]).not.toBe(before[i]?.[0]);
      expect(texts7d[2]).toBe("vs previous 7 days");
    }
    expect(screen.getByRole("img", { name: /Nov 23 to Nov 29, \$22,265/ })).toBeInTheDocument();
    expect(window.location.search).toBe("?tab=main&range=7d");
    expect(onRangeChange).toHaveBeenCalledExactlyOnceWith("7d");
  });

  it("starts with the range in the address, and with its own for one it doesn't know", () => {
    window.history.replaceState(null, "", "/?range=90d");
    const { unmount } = render(block());
    expect(screen.getByRole("radio", { name: "90d" })).toBeChecked();
    expect(texts("Revenue")[2]).toBe("vs previous 90 days");
    unmount();
    window.history.replaceState(null, "", "/?range=toString");
    render(block({ defaultRange: "12m" }));
    expect(screen.getByRole("radio", { name: "12m" })).toBeChecked();
  });

  it("still changes the range where the address can't be written", async () => {
    vi.spyOn(window.history, "replaceState").mockImplementation(() => {
      throw new DOMException("Not here", "SecurityError");
    });
    render(block());
    await pick("7d");
    expect(texts("Revenue")[0]).toBe("$22,265");
  });

  it("exports the range on show", async () => {
    const onExport = vi.fn();
    render(block({ onExport }));
    await userEvent.click(screen.getByRole("button", { name: "Export" }));
    expect(onExport).toHaveBeenCalledWith(overviewCsv("30d", sampleData["30d"]));
    await pick("7d");
    await userEvent.click(screen.getByRole("button", { name: "Export" }));
    expect(onExport.mock.lastCall?.[0].name).toBe("overview-7d.csv");
  });

  it("shows skeletons in place of the cards and the charts while it loads", () => {
    render(block({ loading: true }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Overview");
    expect(document.querySelectorAll("[data-slot=stat-card]")).toHaveLength(0);
    const parts = [...document.querySelectorAll("[data-part]")].map((el) =>
      el.getAttribute("data-part"),
    );
    expect(parts).toEqual([
      "kpi",
      "kpi",
      "kpi",
      "kpi",
      "revenue",
      "plans",
      "customers",
      "activity",
    ]);
    for (const el of document.querySelectorAll("[data-part]")) {
      expect(el.querySelectorAll("[data-slot=skeleton]").length).toBeGreaterThan(0);
    }
    expect(screen.getByText("Loading the overview")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Export" })).toBeDisabled();
  });

  it("shows only what is passed once it gets data of its own", () => {
    render(block({ data: sampleData, title: "Sales" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Sales");
    expect(screen.queryByRole("table", { name: "Top customers" })).toBeNull();
    expect(screen.queryByText("Recent activity")).toBeNull();
  });

  it("renders on the server and has no accessibility problems", async () => {
    expect(renderToString(block())).toContain("$84,210");
    const { container } = render(block());
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-BLK-32 The range, its file and its sample", () => {
  it("writes the numbers and a row per day", () => {
    const { name, csv } = overviewCsv("30d", sampleData["30d"]);
    expect(name).toBe("overview-30d.csv");
    const lines = csv.replace("\uFEFF", "").trimEnd().split("\r\n");
    expect(lines.slice(0, 5)).toEqual([
      "Metric,Value,Change,Change unit,Compared with",
      "Revenue (USD),84210,6.1,%,previous 30 days",
      "New customers,312,12,%,previous 30 days",
      "Churn (%),1.8,-0.3,pts,previous 30 days",
      "Active users,12480,3.4,%,previous 30 days",
    ]);
    const days = lines.slice(lines.indexOf("Day,Revenue (USD),Previous period (USD)") + 1);
    expect(days).toHaveLength(30);
    expect(days[0]).toBe("2026-10-31,2457,2316");
    expect(days.at(-1)).toBe("2026-11-29,3581,3375");
    expect(csv.lastIndexOf("\uFEFF")).toBe(0);
    expect(overviewCsv("12m", sampleData["12m"]).csv).toContain("Month,Revenue (USD)");
  });

  it("has all four ranges, whose revenue, points and plans add up", () => {
    expect(ranges.map((range) => sampleData[range].revenue.length)).toEqual([7, 30, 90, 12]);
    for (const range of ranges) {
      const { kpis, revenue, plans } = sampleData[range];
      const sum = revenue.reduce((total, point) => total + point.value, 0);
      expect(kpis[0]?.value).toBe(sum);
      expect(plans.reduce((total, plan) => total + plan.value, 0)).toBe(sum);
    }
  });

  it("reads only the ranges it has", () => {
    expect(
      ["?range=7d", "?a=1&range=12m", "?range=1d", "", "?range=constructor"].map(rangeFromSearch),
    ).toEqual(["7d", "12m", undefined, undefined, undefined]);
  });

  it("labels the axis the same in every time zone, with the first and the last point", () => {
    expect(axisTicks(30)).toEqual([0, 7, 15, 22, 29]);
    expect(axisTicks(1)).toEqual([0]);
    expect(axisTicks(12)).toEqual([1, 3, 5, 7, 9, 11]);
    expect([pointLabel("2026-10-31"), pointLabel("2026-11-29"), pointLabel("2026-11")]).toEqual([
      "Oct 31",
      "Nov 29",
      "Nov",
    ]);
  });

  it("lists the components its files import", () =>
    expectUsesMatchImports("dashboard-01", ["dashboard-01.tsx", "format.ts"], []));
});
