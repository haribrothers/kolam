import { expect, type Locator, test } from "@playwright/test";
import { openCharts, ticks, xTicks } from "./support/data-blocks";

const revenueChart = (block: Locator) => block.getByRole("img", { name: /^Revenue by month/ });
const headline = (block: Locator) =>
  block.locator("[data-slot=stat-card]").first().locator("[data-slot=stat-card-value]");
const sublabel = (block: Locator) =>
  block.locator("[data-slot=stat-card]").first().locator("[data-slot=stat-card-delta-label]");

/** The centre of the x-axis tick labelled `label`. */
async function tickX(chart: Locator, label: string): Promise<number> {
  const tick = chart.locator(".recharts-cartesian-axis-tick-value", { hasText: label }).first();
  const box = await tick.boundingBox();
  if (!box) throw new Error(`no ${label} tick`);
  return box.x + box.width / 2;
}

test.describe("US-DATA-10 Explore the revenue area chart by hover and keyboard", () => {
  test.use({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });

  test("puts the hovered month in the headline, and goes back when the pointer leaves", async ({
    page,
  }) => {
    const block = await openCharts(page);
    const chart = revenueChart(block);
    const box = await chart.boundingBox();
    if (!box) throw new Error("no chart");
    // August sits halfway between the Jul and Sep labels.
    const x = ((await tickX(chart, "Jul")) + (await tickX(chart, "Sep"))) / 2;
    await page.mouse.move(x, box.y + box.height / 2);
    await expect(headline(block)).toHaveText("$38,200");
    await expect(sublabel(block)).toHaveText("Aug 2026");
    await expect(chart.locator(".recharts-reference-line")).toHaveCount(1);
    await page.mouse.move(box.x + box.width / 2, box.y - 200);
    await expect(headline(block)).toHaveText("$52,480");
    await expect(sublabel(block)).toHaveText("vs last year");
  });

  test("moves the marked month with Left, Right, Home and End, and announces it", async ({
    page,
  }) => {
    const block = await openCharts(page);
    const chart = revenueChart(block);
    await chart.focus();
    await page.keyboard.press("Home");
    await expect(sublabel(block)).toHaveText("Jan 2026");
    await page.keyboard.press("ArrowRight");
    await expect(sublabel(block)).toHaveText("Feb 2026");
    await page.keyboard.press("End");
    await expect(sublabel(block)).toHaveText("Dec 2026");
    for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowLeft");
    await expect(sublabel(block)).toHaveText("Aug 2026");
    await expect(chart.locator("..").locator("[aria-live=polite]")).toHaveText(
      "August 2026, $38,200",
    );
  });

  test("marks December with a halo and labels every other month when idle", async ({ page }) => {
    const block = await openCharts(page);
    const chart = revenueChart(block);
    await expect(chart.locator(".recharts-reference-dot")).toHaveCount(2);
    await expect.poll(() => xTicks(chart)).toEqual(["Jan", "Mar", "May", "Jul", "Sep", "Nov"]);
    // The axis is compact; the headline is in full.
    expect((await ticks(chart)).some((label) => /^\d+k$/.test(label))).toBe(true);
  });
});
