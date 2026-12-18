import { expect, test } from "@playwright/test";

// The tested build is staging's, whose registry holds the internal items too.
test.describe("US-BLK-04 Hide blocks of kits that have not shipped", () => {
  test("marks internal blocks with a neutral badge on staging", async ({ page }) => {
    await page.goto("/blocks");
    await expect(page.locator("[data-category=hero-sections]")).toContainText("Internal");
    await page.goto("/blocks/hero-sections");
    const frame = page.locator("[data-block=hero-01]");
    await expect(frame.locator("[data-slot=badge]")).toHaveText("Internal");
    await page.goto("/blocks/hero-sections/hero-01");
    await expect(page.getByRole("main").locator("[data-slot=badge]").first()).toHaveText(
      "Internal",
    );
  });

  test("answers 404 for a block or category the registry doesn't list", async ({ page }) => {
    for (const path of [
      "/blocks/calendars",
      "/blocks/calendars/calendar-01",
      "/blocks/kanban-boards",
      "/blocks/hero-sections/hero-99",
      "/blocks/data-tables/hero-01",
      "/preview/calendar-01",
    ]) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(404);
    }
    await page.goto("/blocks/calendars/calendar-01");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.goto("/blocks");
    await expect(page.getByText(/Calendars|Kanban boards/)).toHaveCount(0);
  });
});
