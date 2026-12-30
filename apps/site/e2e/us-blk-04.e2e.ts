import { expect, test } from "./support/test";

// Every block that has shipped is a preview until Kolam UI 1.0.
test.describe("US-BLK-04 Hide blocks of kits that have not shipped", () => {
  test("marks preview blocks with a neutral badge", async ({ page }) => {
    await page.goto("/blocks");
    await expect(page.locator("[data-category=hero-sections]")).toContainText("Preview");
    await page.goto("/blocks/hero-sections");
    const frame = page.locator("[data-block=hero-01]");
    await expect(frame.locator("[data-slot=badge]")).toHaveText("Preview");
    await page.goto("/blocks/hero-sections/hero-01");
    await expect(page.getByRole("main").locator("[data-slot=badge]").first()).toHaveText("Preview");
  });

  test("marks a preview block's ⌘K result, and leaves the hidden kits out of the search", async ({
    page,
  }) => {
    await page.goto("/blocks");
    const dialog = page.getByRole("dialog", { name: "Search Kolam" });
    await expect(async () => {
      await page.locator("body").press("ControlOrMeta+k");
      await expect(dialog).toBeVisible({ timeout: 500 });
    }).toPass();
    await dialog.getByRole("combobox").fill("hero-02");
    const result = dialog
      .getByRole("group", { name: "Blocks" })
      .getByRole("option", { name: /Split hero with product shot/ });
    await expect(result).toContainText("Blocks / Hero sections");
    await expect(result.locator("[data-slot=badge]")).toHaveText("Preview");
    // A component's result has none.
    await dialog.getByRole("combobox").fill("button");
    await expect(
      dialog
        .getByRole("group", { name: "Components" })
        .getByRole("option")
        .first()
        .locator("[data-slot=badge]"),
    ).toHaveCount(0);
    await dialog.getByRole("combobox").fill("hero-02");
    await result.click();
    await expect(page).toHaveURL("/blocks/hero-sections/hero-02");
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
