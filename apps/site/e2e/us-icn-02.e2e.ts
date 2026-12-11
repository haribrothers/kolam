import { expect, type Page, test } from "@playwright/test";

const grid = (page: Page) => page.getByTestId("icon-grid");
const tile = (page: Page, name: string) => grid(page).locator(`[data-icon-tile="${name}"]`);
const detail = (page: Page) => page.getByTestId("icon-source");
const strokeSlider = (page: Page) => page.getByRole("slider", { name: "Stroke" });

/** Picks a pack in the Pack select. */
async function pickPack(page: Page, label: string) {
  await page.getByLabel("Pack", { exact: true }).click();
  await page.getByRole("option", { name: label, exact: true }).click();
}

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
    await pickPack(page, "Phosphor");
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
    await pickPack(page, "Remix Icon");
    await expect(strokeSlider(page)).toBeDisabled();
    await pickPack(page, "Tabler");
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
    await pickPack(page, "Heroicons");
    await expect(tile(page, "home").locator("svg")).toHaveAttribute("data-pack", "heroicons");
    // Only the rows on screen are drawn, so the search brings the tile up.
    await page.getByRole("searchbox", { name: "Search icons" }).fill("git");
    await expect(tile(page, "git-branch").locator("svg")).toHaveAttribute("data-pack", "lucide");
    await tile(page, "git-branch").click();
    await expect(detail(page)).toHaveText("Not in Heroicons. Lucide is used.");
  });

  test("lists every icon in the pack, the Kolam names first, drawing only the rows on screen", async ({
    page,
  }) => {
    await expect(
      page.getByRole("heading", { level: 3, name: "Works in every pack (93)" }),
    ).toBeVisible();
    const more = page.getByRole("heading", { level: 3, name: /^More in Lucide \(\d+\)$/ });
    await expect(more).toBeAttached();
    const total = Number((await more.textContent())?.match(/\((\d+)\)/)?.[1]);
    expect(total).toBeGreaterThan(1000);
    // Only the rows near the screen are in the page.
    expect(await grid(page).getByRole("option").count()).toBeLessThan(400);
    await pickPack(page, "Phosphor");
    await expect(
      page.getByRole("heading", { level: 3, name: /^More in Phosphor \(\d+\)$/ }),
    ).toBeAttached();
  });

  test("searches the Kolam names and the rest of the pack", async ({ page }) => {
    await page.getByRole("searchbox", { name: "Search icons" }).fill("rocket");
    await expect(page.getByRole("heading", { level: 3, name: /^Works in every pack/ })).toHaveCount(
      0,
    );
    await expect(grid(page).locator('[data-pack-tile="Rocket"]')).toBeVisible();
    await grid(page).locator('[data-pack-tile="Rocket"]').click();
    await expect(
      page.getByRole("heading", { level: 2, name: "rocket", exact: true }),
    ).toBeVisible();
    await expect(detail(page)).toHaveText("Only in Lucide. It won't change when you switch packs.");
  });
});
