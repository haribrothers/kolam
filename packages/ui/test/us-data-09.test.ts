// @vitest-environment node
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { revenueDescription, trendSentence } from "../blocks/charts-01/charts-01";
import { type Range, sampleData } from "../blocks/charts-01/sample-data";

const json = async (file: string) =>
  JSON.parse(await readFile(new URL(file, import.meta.url), "utf8")) as {
    kind: string;
    packages: string[];
    uses: string[];
  };

describe("US-DATA-09 Install number-first chart cards", () => {
  it("is a block that uses the chart items and needs Recharts and @kolamui/motion", async () => {
    const item = await json("../blocks/charts-01/item.json");
    expect(item.kind).toBe("block");
    expect(item.packages).toEqual(["@kolamui/motion", "recharts"]);
    expect(item.uses).toEqual(
      expect.arrayContaining([
        "chart",
        "stat-card",
        "bar-list",
        "card",
        "segmented-control",
        "dropdown-menu",
        "table",
      ]),
    );
    expect((await json("../src/stat-card/item.json")).packages).toContain("@kolamui/motion");
    expect((await json("../src/chart/item.json")).packages).toContain("recharts");
  });

  it("ends the 12-month revenue at $52,480, up 11.2% on last year", () => {
    const year = sampleData["12m"];
    expect(year.revenue.at(-1)?.value).toBe(52480);
    expect(year.revenue[7]).toMatchObject({ label: "Aug 2026", value: 38200 });
    expect(year.revenueDelta).toBe(11.2);
    expect(year.revenueCompare).toBe("vs last year");
    expect(year.activeUsersNow).toBe(8412);
    expect(year.activeUsersChange).toBe("+312 this week");
  });
});

describe("US-DATA-11 KPI cards, the donut and the bar list", () => {
  it("has the three KPIs with their series colours, and plan shares that round to 52, 31, 12, 5", () => {
    const year = sampleData["12m"];
    expect(year.kpis.map((k) => [k.label, k.deltaText, k.color])).toEqual([
      ["New sign-ups", "+8.4%", 2],
      ["Conversion", "+0.4 pts", 3],
      ["Churn", "+0.3 pts", 5],
    ]);
    const total = year.planMix.reduce((sum, plan) => sum + plan.value, 0);
    expect(total).toBe(1284);
    expect(year.planMix.map((plan) => Math.round((plan.value / total) * 100))).toEqual([
      52, 31, 12, 5,
    ]);
  });
});

describe("US-DATA-12 Switch the date range for every chart", () => {
  it.each([
    ["30d", "vs previous 30 days"],
    ["7d", "vs previous 7 days"],
  ] as const)("compares %s with %s", (range, compare) => {
    expect(sampleData[range].revenueCompare).toBe(compare);
  });

  it("always has 14 active-user bars, the last 7 solid for 7d", () => {
    for (const range of ["7d", "30d", "12m"] as Range[]) {
      expect(sampleData[range].activeUsers).toHaveLength(14);
    }
    expect(sampleData["7d"].solidFrom).toBe(7);
    expect(sampleData["12m"].solidFrom).toBe(13);
  });

  it("labels the 7-day series by weekday", () => {
    expect(sampleData["7d"].revenue.map((p) => p.at)).toEqual([
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
      "Sun",
    ]);
  });
});

describe("US-DATA-14 Give every chart a text alternative", () => {
  it("describes the revenue chart in words", () => {
    expect(
      revenueDescription(
        "12m",
        sampleData["12m"].revenue.map((p) => p.value),
      ),
    ).toBe("Revenue by month, January to December, rising from 18 to 52 thousand dollars");
  });

  it("names a sparkline by its trend", () => {
    expect(trendSentence("New sign-ups", [8, 9, 13])).toBe("Sign-ups trending up");
    expect(trendSentence("Churn", [2.5, 2.3])).toBe("Churn trending down");
  });
});
