import { expect, test } from "@playwright/test";
import { openCharts } from "./support/data-blocks";

test.describe("US-DATA-11 Show KPI sparklines, a donut and a ranked bar list", () => {
  test.use({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });

  test("shows three equal KPI cards with their sparklines", async ({ page }) => {
    const block = await openCharts(page);
    const kpis = block
      .locator("[data-slot=stat-card]")
      .filter({ has: page.locator("[data-slot=sparkline]") });
    await expect(kpis).toHaveCount(3);
    await expect(kpis.locator("[data-slot=stat-card-value]")).toHaveText(["1,920", "4.6%", "2.1%"]);
    await expect(kpis.locator("[data-slot=stat-card-delta]")).toHaveText([
      "Good: +8.4%",
      "Good: +0.4 pts",
      "Bad: +0.3 pts",
    ]);
    const widths = await kpis.evaluateAll((cards) =>
      cards.map((c) => Math.round(c.getBoundingClientRect().width)),
    );
    expect(new Set(widths).size).toBe(1);
    const strokes = await kpis
      .locator("[data-slot=sparkline] .recharts-area-curve")
      .evaluateAll((paths) => paths.map((p) => p.getAttribute("stroke")));
    expect(strokes).toEqual(["var(--chart-2)", "var(--chart-3)", "var(--chart-5)"]);
  });

  test("centres 1,284 customers in the donut and lists the plan shares in order", async ({
    page,
  }) => {
    const block = await openCharts(page);
    const donut = block.locator("[data-slot=donut-chart]");
    await expect(donut).toContainText("1,284");
    await expect(donut).toContainText("customers");
    await expect(donut.locator("li")).toHaveText(["Free52%", "Pro31%", "Team12%", "Business5%"]);
  });

  test("dims the other segments and shows the share and count on focus", async ({ page }) => {
    const block = await openCharts(page);
    const rows = block.locator("[data-slot=donut-chart] li");
    await rows.nth(1).focus();
    await expect(rows.nth(0)).toHaveAttribute("data-dimmed", "true");
    await expect(rows.nth(1)).not.toHaveAttribute("data-dimmed");
    await expect(block.locator("[data-slot=donut-chart]")).toContainText("398 customers");
  });

  test("ranks the traffic sources with the longest bar at full width", async ({ page }) => {
    const block = await openCharts(page);
    const list = block.getByRole("list", { name: "Traffic sources" });
    await expect(list.getByRole("listitem")).toHaveText([
      "Organic search48%",
      "Direct27%",
      "Referral16%",
      "Social9%",
    ]);
    await expect(list.locator("[data-slot=bar-list-bar]").first()).toHaveAttribute(
      "style",
      /width: ?100%/,
    );
  });
});
