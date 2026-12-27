import { readFile } from "node:fs/promises";
import { expect, type Locator, test } from "@playwright/test";
import { gridOf, openBlock } from "./support/block-preview";

const revenue = (block: Locator) => block.locator("[data-slot=stat-card-value]").first();
const heights = (found: Locator) =>
  found.evaluateAll((elements) => elements.map((el) => el.getBoundingClientRect().height));

test.describe("US-BLK-32 Dashboard numbers for a range", () => {
  test("keeps the range in the address over a reload, and downloads it as a file", async ({
    page,
  }) => {
    const block = await openBlock(page, "dashboard-01");
    const exported = async () => {
      const download = page.waitForEvent("download");
      await block.getByRole("button", { name: "Export" }).click();
      const file = await download;
      return { name: file.suggestedFilename(), text: await readFile(await file.path(), "utf8") };
    };
    const first = await exported();
    expect(first.name).toBe("overview-30d.csv");
    expect(first.text).toContain("Revenue (USD),84210,6.1,%,previous 30 days");
    expect(first.text.match(/^2026-\d\d-\d\d,\d+,\d+$/gm)).toHaveLength(30);

    await block.getByRole("radio", { name: "7d" }).click();
    await expect(revenue(block)).toHaveText("$22,265");
    await expect(block.getByText("vs previous 7 days")).toHaveCount(4);
    expect(new URL(page.url()).search).toBe("?range=7d");
    await page.reload();
    await expect(page.locator("main[data-ready]")).toBeVisible();
    await expect(block.getByRole("radio", { name: "7d" })).toBeChecked();
    await expect(revenue(block)).toHaveText("$22,265");
    expect((await exported()).name).toBe("overview-7d.csv");
  });

  test("loads in the shape of the cards and the chart", async ({ page }) => {
    const block = await openBlock(page, "dashboard-01");
    await expect(block.locator("[data-slot=chart] svg")).toBeVisible();
    const cards = block.locator("[data-slot=card], [data-slot=stat-card]");
    await expect(cards).toHaveCount(8);
    const full = await heights(cards);
    await openBlock(page, "dashboard-01", { query: "?state=loading" });
    const parts = block.locator("[data-part]");
    await expect(parts).toHaveCount(8);
    const loading = await heights(parts);
    for (const [i, height] of loading.entries()) {
      expect(Math.abs(height - (full[i] ?? 0)), `card ${i}`).toBeLessThanOrEqual(6);
    }
  });

  test("has four numbers across, two on a tablet and one on a phone", async ({ page }) => {
    const block = await openBlock(page, "dashboard-01");
    const cards = block.locator("[data-slot=stat-card]");
    expect(await gridOf(cards)).toEqual({ columns: 4, rows: 1 });
    await page.setViewportSize({ width: 768, height: 900 });
    expect(await gridOf(cards)).toEqual({ columns: 2, rows: 2 });
    await page.setViewportSize({ width: 390, height: 900 });
    expect(await gridOf(cards)).toEqual({ columns: 1, rows: 4 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });

  test("changes its range and says where the file is in the gallery's sandbox, with nothing in the console", async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text());
    });
    page.on("pageerror", (error) => problems.push(String(error)));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/blocks/dashboard-shells");
    const frame = page.locator('[data-block="dashboard-01"]');
    await frame.scrollIntoViewIfNeeded();
    const block = frame.frameLocator("iframe");
    await expect(block.locator("main[data-ready]")).toBeVisible();
    await block.getByRole("radio", { name: "90d" }).click();
    await expect(block.getByText("vs previous 90 days")).toHaveCount(4);
    await block.getByRole("button", { name: "Export" }).click();
    await expect(block.locator("[data-slot=sample-note]")).toContainText("overview-90d.csv");
    expect(problems).toEqual([]);
  });
});
