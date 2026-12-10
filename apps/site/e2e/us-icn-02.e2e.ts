import { expect, type Page, test } from "@playwright/test";

const grid = (page: Page) => page.getByRole("listbox", { name: "Icons" });
const tile = (page: Page, name: string) => grid(page).locator(`[data-icon-tile="${name}"]`);
const detail = (page: Page) => page.getByTestId("icon-source");
const strokeSlider = (page: Page) => page.getByRole("slider", { name: "Stroke" });

test.describe("US-ICN-02 search and preview icons", () => {
  test.use({ viewport: { width: 1440, height: 950 } });

  test.beforeEach(async ({ page }) => {
    await page.goto("/icons");
    await expect(page.getByRole("heading", { level: 1, name: "Icons" })).toBeVisible();
  });

  test("finds trash when the reader searches for delete", async ({ page }) => {
    await page.getByRole("searchbox", { name: "Search icons" }).fill("delete");
    await expect(tile(page, "trash")).toBeVisible();
    await expect(tile(page, "calendar")).toHaveCount(0);
  });

  test("redraws every tile in the chosen pack and names it in the detail line", async ({
    page,
  }) => {
    await expect(tile(page, "home").locator("svg")).toHaveAttribute("data-pack", "lucide");
    await page.getByLabel("Pack").selectOption({ label: "Phosphor" });
    for (const name of ["home", "calendar", "trash", "sparkles"]) {
      await expect(tile(page, name).locator("svg")).toHaveAttribute("data-pack", "phosphor");
    }
    await expect(detail(page)).toHaveText("From Phosphor. Same name in every pack.");
  });

  test("redraws stroke drawings at the slider's width: 1 to 3 in steps of 0.5, 2 by default", async ({
    page,
  }) => {
    const slider = strokeSlider(page);
    await expect(slider).toHaveAttribute("min", "1");
    await expect(slider).toHaveAttribute("max", "3");
    await expect(slider).toHaveAttribute("aria-valuenow", "2");
    await expect(tile(page, "home").locator("svg")).toHaveAttribute("stroke-width", "2");
    await slider.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(slider).toHaveAttribute("aria-valuenow", "1.5");
    await expect(tile(page, "home").locator("svg")).toHaveAttribute("stroke-width", "1.5");
    await expect(page.getByTestId("icon-preview").locator("svg")).toHaveAttribute(
      "stroke-width",
      "1.5",
    );
  });

  test("turns the slider off for a pack of filled drawings", async ({ page }) => {
    await page.getByLabel("Pack").selectOption({ label: "Remix Icon" });
    await expect(strokeSlider(page)).toBeDisabled();
    await page.getByLabel("Pack").selectOption({ label: "Tabler" });
    await expect(strokeSlider(page)).toBeEnabled();
  });

  test("moves focus between tiles with the arrow keys and shows the tile on Enter", async ({
    page,
  }) => {
    // The grid is one Tab stop: the selected tile.
    await tile(page, "calendar").focus();
    await expect(grid(page).locator("[tabindex='0']")).toHaveCount(1);
    await page.keyboard.press("ArrowRight");
    await expect(tile(page, "mail")).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await expect(tile(page, "users")).toBeFocused();
    // Seven tiles to a row: down moves to the same place in the next row.
    await page.keyboard.press("ArrowDown");
    await expect(tile(page, "x")).toBeFocused();
    await expect(tile(page, "calendar")).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 2, name: "x", exact: true })).toBeVisible();
    await expect(tile(page, "x")).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("icon-preview").locator("svg")).toHaveAttribute("data-icon", "x");
  });

  test("says so when nothing matches", async ({ page }) => {
    await page.getByRole("searchbox", { name: "Search icons" }).fill("zzqx");
    await expect(page.getByText('No icons match "zzqx".')).toBeVisible();
  });

  test("draws a name the pack lacks with Lucide and says so", async ({ page }) => {
    await page.getByLabel("Pack").selectOption({ label: "Heroicons" });
    await expect(tile(page, "git-branch").locator("svg")).toHaveAttribute("data-pack", "lucide");
    await expect(tile(page, "home").locator("svg")).toHaveAttribute("data-pack", "heroicons");
    await tile(page, "git-branch").click();
    await expect(detail(page)).toHaveText("Not in Heroicons. Lucide is used.");
  });
});
