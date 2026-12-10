import { expect, type Page, test } from "@playwright/test";

const titles = ["Empty inbox", "No results", "Success", "Not found", "Offline", "Welcome"];
const names = ["empty-inbox", "no-results", "success", "not-found", "offline", "welcome"];
const themeSwitch = (page: Page) => page.getByRole("radiogroup", { name: "Theme" });

/** The colour the first card's accent highlights draw in. */
const accentColour = (page: Page) =>
  page
    .getByTestId("illustration-card")
    .first()
    .locator("[data-part=accent]")
    .evaluate((element) => getComputedStyle(element).color);

test.describe("US-ICN-07 and US-ICN-08 illustrations across themes", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("shows the six illustrations, each with its snippet", async ({ page }) => {
    await page.goto("/illustrations");
    await expect(page.getByRole("heading", { level: 1, name: "Illustrations" })).toBeVisible();
    const cards = page.getByTestId("illustration-card");
    await expect(cards).toHaveCount(6);
    await expect(cards.getByRole("heading", { level: 2 })).toHaveText(titles);
    for (const [index, name] of names.entries()) {
      await expect(cards.nth(index)).toContainText(`<Illustration name="${name}" />`);
      // Decoration without a title: hidden from assistive tech.
      await expect(cards.nth(index).locator("[data-slot=illustration]")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
    }
  });

  test("re-colours every card in place when the theme changes", async ({ page }) => {
    await page.goto("/illustrations");
    await expect(themeSwitch(page).getByRole("radio")).toHaveText([
      "Kolam",
      "Turmeric",
      "Peacock",
      "Neel",
    ]);
    // Midnight waits for phase 6.
    await expect(themeSwitch(page).getByRole("radio", { name: "Midnight" })).toHaveCount(0);
    const kolam = await accentColour(page);
    const url = page.url();
    await themeSwitch(page).getByRole("radio", { name: "Peacock" }).click();
    await expect.poll(() => accentColour(page)).not.toBe(kolam);
    expect(page.url()).toBe(url);
  });

  test("moves to the next theme with the Right arrow", async ({ page }) => {
    await page.goto("/illustrations");
    await themeSwitch(page).getByRole("radio", { name: "Kolam" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(themeSwitch(page).getByRole("radio", { name: "Turmeric" })).toBeChecked();
  });

  test("copies a card's snippet", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/illustrations");
    await page
      .getByTestId("illustration-card")
      .filter({ hasText: "No results" })
      .getByRole("button", { name: /Copy/ })
      .click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      '<Illustration name="no-results" />',
    );
  });

  test("stacks the cards in one column under 640 px", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/illustrations");
    const cards = page.getByTestId("illustration-card");
    const first = await cards.nth(0).boundingBox();
    const second = await cards.nth(1).boundingBox();
    expect(second?.x).toBe(first?.x);
    expect((second?.y ?? 0) > (first?.y ?? 0)).toBe(true);
  });
});
