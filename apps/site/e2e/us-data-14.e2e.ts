import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { openCharts } from "./support/data-blocks";

test.describe("US-DATA-14 Give every chart a text alternative and a table view", () => {
  test.use({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });

  test("names the revenue chart and the donut for screen readers", async ({ page }) => {
    const block = await openCharts(page);
    await expect(
      block.getByRole("img", {
        name: "Revenue by month, January to December, rising from 18 to 52 thousand dollars",
      }),
    ).toBeVisible();
    await expect(
      block.getByRole("img", {
        name: "Customers by plan: Free 52%, Pro 31%, Team 12%, Business 5%",
      }),
    ).toBeVisible();
    await expect(block.getByRole("img", { name: "Sign-ups trending up" })).toBeVisible();
  });

  test("swaps a chart for a table with a caption, and back", async ({ page }) => {
    const block = await openCharts(page);
    await block.getByRole("button", { name: "Revenue options" }).click();
    await page.getByRole("menuitem", { name: "Show as table" }).click();
    const table = block.getByRole("table", { name: "Revenue" });
    await expect(table).toBeVisible();
    await expect(table.getByRole("row")).toHaveCount(13);
    await expect(table.getByRole("row").nth(8)).toContainText("$38,200");
    await block.getByRole("button", { name: "Revenue options" }).click();
    await page.getByRole("menuitem", { name: "Show as chart" }).click();
    await expect(table).toHaveCount(0);
    await expect(block.getByRole("img", { name: /^Revenue by month/ })).toBeVisible();
  });

  test("gives every card a table view", async ({ page }) => {
    const block = await openCharts(page);
    for (const name of ["Active users", "New sign-ups", "Plan mix", "Traffic sources"]) {
      await block.getByRole("button", { name: `${name} options` }).click();
      await page.getByRole("menuitem", { name: "Show as table" }).click();
    }
    await expect(block.getByRole("table")).toHaveCount(4);
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`has no axe violations, ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await openCharts(page);
      const results = await new AxeBuilder({ page }).include("main").analyze();
      expect(results.violations).toEqual([]);
    });
  }
});
