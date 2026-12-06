import { expect, type Page, test } from "@playwright/test";

const cards = (page: Page) => page.getByTestId("component-card");
const count = (page: Page) => page.getByTestId("component-count");
const category = (page: Page) => page.getByRole("group", { name: "Category" });

test.describe("US-CMP-39 Browse and filter the component index", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("shows the title, the intro and the count of released items", async ({ page }) => {
    await page.goto("/docs/components");
    await expect(page.getByRole("heading", { level: 1, name: "Components" })).toBeVisible();
    await expect(page.getByRole("main")).toContainText(
      "Accessible building blocks, from a label to a Gantt chart. Add any of them with npx kolamui add <name>.",
    );
    await expect(count(page)).toHaveText("75 components");
    await expect(cards(page)).toHaveCount(75);
  });

  test("shows only overlays when Overlays is picked, and updates the count", async ({ page }) => {
    await page.goto("/docs/components");
    await category(page).getByRole("button", { name: "Overlays" }).click();
    await expect(count(page)).toHaveText("9 components");
    await expect(cards(page).getByRole("link")).toHaveText([
      "Alert dialog",
      "Context menu",
      "Dialog",
      "Drawer",
      "Dropdown menu",
      "Hover card",
      "Popover",
      "Sheet",
      "Tooltip",
    ]);
  });

  test("hides the chips of categories with no released item", async ({ page }) => {
    await page.goto("/docs/components");
    await expect(category(page).getByRole("button")).toHaveText([
      "All",
      "Inputs & forms",
      "Overlays",
      "Navigation",
      "Data display",
      "Feedback",
      "Layout",
      "Date & time",
      "Media",
    ]);
  });

  test('finds Calendar, Date picker and Date range picker for "date"', async ({ page }) => {
    await page.goto("/docs/components");
    await page.getByRole("searchbox", { name: "Filter components" }).fill("date");
    await expect(cards(page).getByRole("link")).toHaveText([
      "Calendar",
      "Date picker",
      "Date range picker",
    ]);
    await expect(count(page)).toHaveText("3 components");
  });

  test("says so when nothing matches", async ({ page }) => {
    await page.goto("/docs/components");
    await page.getByRole("searchbox", { name: "Filter components" }).fill("zebra");
    await expect(page.getByText('No components match "zebra".')).toBeVisible();
    await expect(cards(page)).toHaveCount(0);
  });

  test("opens a component's page from its card", async ({ page }) => {
    await page.goto("/docs/components");
    await cards(page).and(page.locator('[data-name="dialog"]')).getByRole("link").click();
    await expect(page).toHaveURL(/\/docs\/components\/dialog$/, { timeout: 30_000 });
    await expect(page.getByRole("heading", { level: 1, name: "Dialog" })).toBeVisible();
  });

  test('marks cards without a Radix variant "Base UI only" under Radix', async ({ page }) => {
    await page.goto("/docs/components");
    const autocomplete = cards(page).and(page.locator('[data-name="autocomplete"]'));
    const dialog = cards(page).and(page.locator('[data-name="dialog"]'));
    await expect(autocomplete).not.toContainText("Base UI only");
    await page.getByRole("radio", { name: "Radix" }).click();
    await expect(autocomplete).toContainText("Base UI only");
    await expect(dialog).not.toContainText("Base UI only");
    const stored = await page.evaluate(() => localStorage.getItem("kolam-docs-preview"));
    expect(JSON.parse(stored ?? "{}").primitives).toBe("radix");
  });

  test("draws each card's thumbnail in markup and plays its action on hover, with no frames", async ({
    page,
  }) => {
    await page.goto("/docs/components");
    await expect(page.locator("[data-testid=component-card] iframe")).toHaveCount(0);
    const thumbnails = page.getByTestId("component-thumbnail");
    await expect(thumbnails).toHaveCount(await cards(page).count());
    await expect(page.locator("[data-thumbnail=fallback]")).toHaveCount(0);
    const segmented = cards(page).and(page.locator('[data-name="segmented-control"]'));
    const pill = segmented.getByTestId("component-thumbnail").locator("span").first();
    const before = await pill.evaluate((el) => getComputedStyle(el).translate);
    await segmented.hover();
    await expect.poll(() => pill.evaluate((el) => getComputedStyle(el).translate)).not.toBe(before);
  });

  test("shows each thumbnail's end state at once with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/docs/components");
    const toggle = cards(page)
      .and(page.locator('[data-name="switch"]'))
      .getByTestId("component-thumbnail");
    const moving = await toggle.locator("span").evaluateAll(
      (els) =>
        els.filter((el) => {
          const style = getComputedStyle(el);
          return (
            style.transitionProperty !== "none" &&
            style.transitionDuration.split(",").some((part) => part.trim() !== "0s")
          );
        }).length,
    );
    expect(moving).toBe(0);
  });
});
