import { expect, test } from "@playwright/test";
import { openCharts, xTicks } from "./support/data-blocks";

test.describe("US-DATA-12 Switch the date range for every chart", () => {
  test.use({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });

  test("starts on 12m and swaps every card to the 30-day series", async ({ page }) => {
    const block = await openCharts(page);
    const range = block.getByRole("radiogroup", { name: "Date range" });
    await expect(range.getByRole("radio")).toHaveText(["7d", "30d", "12m"]);
    await expect(range.getByRole("radio", { name: "12m" })).toBeChecked();
    await range.getByRole("radio", { name: "30d" }).click();
    const revenue = block.locator("[data-slot=stat-card]").first();
    await expect(revenue.locator("[data-slot=stat-card-delta-label]")).toHaveText(
      "vs previous 30 days",
    );
    await expect(block.getByRole("list", { name: "Traffic sources" })).toContainText(
      "Organic search45%",
    );
  });

  test("labels the 7-day revenue by weekday", async ({ page }) => {
    const block = await openCharts(page);
    await block.getByRole("radio", { name: "7d" }).click();
    const revenue = block.locator("[data-slot=stat-card]").first();
    await expect(revenue.locator("[data-slot=stat-card-delta-label]")).toHaveText(
      "vs previous 7 days",
    );
    await expect
      .poll(() => xTicks(revenue.getByRole("img", { name: /^Revenue by weekday/ })))
      .toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
    // The Active users card still shows 14 bars, the last 7 solid.
    const bars = block.locator(
      "[data-slot=stat-card][data-variant=glow] .recharts-bar-rectangle path",
    );
    await expect(bars).toHaveCount(14);
    await expect(bars.nth(7)).toHaveAttribute("fill", "var(--chart-1)");
    await expect(bars.nth(6)).toHaveAttribute("fill", /^url\(#/);
  });

  test("moves and applies the range with the arrow keys", async ({ page }) => {
    const block = await openCharts(page);
    const range = block.getByRole("radiogroup", { name: "Date range" });
    await range.getByRole("radio", { name: "12m" }).focus();
    await page.keyboard.press("ArrowLeft");
    await expect(range.getByRole("radio", { name: "30d" })).toBeChecked();
    await expect(
      block.locator("[data-slot=stat-card]").first().locator("[data-slot=stat-card-delta-label]"),
    ).toHaveText("vs previous 30 days");
  });
});
